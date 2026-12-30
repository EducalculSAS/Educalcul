import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import type { JsonSchemaContract } from "@/lib/ai/schemas";
import { AI } from "@/lib/ai/models";

/**
 * Educalcul — Couche transport IA de conversation (Mistral, endpoint régional UE).
 * Fournisseur, modèles, URL et variables d'environnement : voir src/lib/ai/models.ts.
 */



// ── Priorité aux échanges en direct ──────────────────────────────────────────
// Un élève qui parle à Calia ou écrit dans le chat doit avoir sa réponse tout de
// suite : ces appels sont marqués « interactifs » (runInteractive). Ils réessaient
// vite sur un 429, et les générations d'arrière-
// plan de la même instance s'effacent le temps qu'ils finissent (yieldToInteractive).
export const interactiveStore = new AsyncLocalStorage<true>();

export let interactiveInFlight = 0;


export function runInteractive<T>(fn: () => Promise<T>): Promise<T> {
  return interactiveStore.run(true, async () => {
    interactiveInFlight += 1;
    try {
      return await fn();
    } finally {
      interactiveInFlight -= 1;
    }
  });
}


/** Les générations d'arrière-plan attendent (4 s au plus) qu'un échange en direct soit terminé. */
export async function yieldToInteractive(maxWaitMs = 4_000): Promise<void> {
  const startedAt = Date.now();
  while (interactiveInFlight > 0 && Date.now() - startedAt < maxWaitMs) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}


export function retryDelayMs(attempt: number, retryAfterHeader: string | null): number {
  const headerSeconds = Number(retryAfterHeader);
  // Sans indication : au moins l'écart minimal du compte Mistral (0,83 requête par seconde).
  const base = Number.isFinite(headerSeconds) && headerSeconds > 0 ? headerSeconds * 1_000 : 1_200 * 2 ** attempt;
  return Math.min(1_500, base) + Math.floor(Math.random() * 150);
}


// Pression de débit : monte à chaque 429 de Mistral, redescend à chaque succès. Les générations d'arrière-plan
// espacent d'autant le démarrage de leurs appels (plan gratuit : on ralentit quand ça sature, on accélère sinon).
export let rateLimitPressureMs = 0;

export function getRateLimitPressureMs(): number {
  return rateLimitPressureMs;
}


/** Attente avant de réessayer un 429 en arrière-plan : Retry-After s'il est donné, sinon 2 s, 4 s, 8 s, 12 s (± aléa). */
export function backgroundRetryDelayMs(attempt: number, retryAfterHeader: string | null): number {
  const headerSeconds = Number(retryAfterHeader);
  // L'attente indiquée par Mistral est suivie (30 s au plus : la tâche planifiée a 300 s en tout).
  const asked = Number.isFinite(headerSeconds) && headerSeconds > 0;
  return (asked ? Math.min(30_000, headerSeconds * 1_000) : Math.min(12_000, 2_000 * 2 ** attempt)) + Math.floor(Math.random() * 400);
}


export type Message = {
  role: "user" | "assistant" | "system";
  content: string | MessageContentPart[];
};

export type MessageContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: string };


// ── Mistral (texte) ──────────────────────────────────────────────────────────

/** Le contenu peut être une simple chaîne, ou (reasoning activé) une liste de
 * chunks {type:"thinking"|"text", ...} — on ne garde que le texte final,
 * jamais la trace de raisonnement (pas destinée à être montrée à l'élève). */
export function extractMistralText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const chunks = content.flatMap((item) => {
      if (typeof item !== "object" || item === null) return [];
      const maybeType = (item as { type?: unknown }).type;
      if (
        maybeType === "text" &&
        typeof (item as { text?: unknown }).text === "string"
      ) {
        return [(item as { text: string }).text];
      }
      if (
        maybeType === "json" &&
        (item as { json?: unknown }).json !== undefined
      ) {
        const json = (item as { json: unknown }).json;
        return [typeof json === "string" ? json : JSON.stringify(json)];
      }
      return [];
    });
    if (chunks.length) return chunks.join("").trim();
  }
  if (typeof content === "object" && content !== null) {
    if ((content as { json?: unknown }).json !== undefined) {
      const json = (content as { json: unknown }).json;
      return typeof json === "string" ? json : JSON.stringify(json);
    }
  }
  return "";
}


export type MistralResult = { ok: boolean; text: string; status: number };

/** Message pour l'élève quand le fournisseur est saturé (429). */
export const AI_BUSY = "Calia reçoit beaucoup de demandes : réessaie dans une minute.";

export class AiBusyError extends Error {
  constructor() {
    super(AI_BUSY);
    this.name = "AiBusyError";
  }
}

// Limites du compte Mistral : 20 000 jetons par minute. Une requête ne doit pas les prendre à elle seule.
export const MAX_INPUT_CHARS = 32_000;
const MAX_OUTPUT_TOKENS = 8_000;

/** Coupe le milieu des textes les plus longs (le début et la consigne finale restent) ; les images ne comptent pas. */
export function boundMessages(msgs: Message[]): Message[] {
  const size = (m: Message) => (typeof m.content === "string" ? m.content.length : 0);
  const out = [...msgs];
  let excess = out.reduce((n, m) => n + size(m), 0) - MAX_INPUT_CHARS;
  for (const i of out.map((_, k) => k).sort((a, b) => size(out[b]) - size(out[a]))) {
    if (excess <= 0) break;
    const text = out[i].content;
    if (typeof text !== "string") continue;
    const keep = Math.max(2_000, text.length - excess);
    if (keep >= text.length) continue;
    const head = Math.ceil(keep / 2);
    out[i] = { ...out[i], content: `${text.slice(0, head)}\n…\n${text.slice(text.length - (keep - head))}` };
    excess -= text.length - keep;
  }
  return out;
}

export type ChatBody = { messages: Message[]; reasoning_effort?: string } & Record<string, unknown>;

/** Cache de prompt : même clé pour les requêtes au même début de consigne. Une empreinte, aucune donnée d'élève. */
function cacheKey(msgs: Message[]): string {
  return `educalcul-${createHash("sha256").update(String(msgs[0]?.content).slice(0, 200)).digest("hex").slice(0, 16)}`;
}

async function postOnce(body: ChatBody, signal?: AbortSignal): Promise<Response> {
  const send = (payload: Record<string, unknown>) =>
    fetch(AI.chat.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${AI.chat.apiKey}` },
      body: JSON.stringify(payload),
      signal,
    });
  const max = typeof body.max_tokens === "number" ? Math.min(body.max_tokens, MAX_OUTPUT_TOKENS) : undefined;
  const payload = { ...body, model: AI.chat.model, messages: boundMessages(body.messages), max_tokens: max, prompt_cache_key: cacheKey(body.messages) };
  let resp = await send(payload);
  // Certains modèles n'acceptent pas « none » : on reprend au plus bas niveau, avec de la marge pour la réflexion.
  if (resp.status === 400 && payload.reasoning_effort === "none" && (await resp.clone().text()).includes("reasoning_effort")) {
    resp = await send({ ...payload, reasoning_effort: "low", max_tokens: max && Math.min(max + 1_000, MAX_OUTPUT_TOKENS) });
  }
  rateLimitPressureMs = resp.status === 429 ? Math.min(6_000, rateLimitPressureMs + 800) : resp.ok ? Math.max(0, rateLimitPressureMs - 200) : rateLimitPressureMs;
  return resp;
}

/**
 * Le seul envoi vers Mistral. Sur un 429 : on attend et on réessaie, 3 fois rapprochées pour un échange en direct,
 * 4 fois de plus en plus espacées en arrière-plan.
 */
export async function postChat(body: ChatBody, signal?: AbortSignal): Promise<Response> {
  const interactive = !!interactiveStore.getStore();
  let resp = await postOnce(body, signal);
  for (let attempt = 0; attempt < (interactive ? 3 : 4) && resp.status === 429 && !signal?.aborted; attempt++) {
    const delay = (interactive ? retryDelayMs : backgroundRetryDelayMs)(attempt, resp.headers.get("retry-after"));
    await new Promise((resolve) => setTimeout(resolve, delay));
    resp = await postOnce(body, signal);
  }
  return resp;
}

export async function callMistralModel(
  msgs: Message[],
  temp: number,
  maxTokens?: number,
  reasoning = false,
  jsonMode = false,
  abortSignal?: AbortSignal,
  jsonSchema?: JsonSchemaContract,
): Promise<MistralResult> {
  const body: ChatBody = { messages: msgs, temperature: temp, reasoning_effort: reasoning ? "high" : "none" };
  if (maxTokens) body.max_tokens = maxTokens;
  // Pour la génération de contenu, le schéma JSON est le contrat unique ; à défaut (schéma refusé), json_object
  // garantit au moins un JSON syntaxiquement valide.
  if (jsonSchema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: jsonSchema.name, description: jsonSchema.description, schema: jsonSchema.schema, strict: true },
    };
  } else if (jsonMode) {
    body.response_format = { type: "json_object" };
  }
  const timeout = AbortSignal.timeout(240_000); // 4 min max
  const resp = await postChat(body, abortSignal ? AbortSignal.any([abortSignal, timeout]) : timeout);
  return { ok: resp.ok, text: await resp.text(), status: resp.status };
}


export async function callMistral(
  msgs: Message[],
  temp = 0.7,
  maxTokens?: number,
  reasoning = false,
  jsonMode = false,
  abortSignal?: AbortSignal,
): Promise<string> {
  const { ok, text, status } = await callMistralModel(msgs, temp, maxTokens, reasoning, jsonMode, abortSignal);

  if (ok) {
    try {
      const parsed = JSON.parse(text);
      const finishReason = parsed?.choices?.[0]?.finish_reason;
      if (finishReason === "length") {
        console.warn(
          `[llm] ${AI.chat.model} hit max_tokens (maxTokens=${maxTokens})`,
        );
        throw new Error(
          "Réponse IA tronquée (max_tokens atteint), réessaie avec un contenu plus court, ou réessaie simplement.",
        );
      }
      const msg = parsed?.choices?.[0]?.message;
      const content = extractMistralText(msg?.content);
      if (content) return content.trim();
      if (msg?.content && typeof msg.content === "object") {
        return JSON.stringify(msg.content).trim();
      }
      return text.trim();
    } catch (e) {
      if (e instanceof Error && e.message.includes("tronquée")) throw e;
      return text.trim();
    }
  }

  console.error(
    `[llm] ${AI.chat.model} error ${status}: ${text.slice(0, 400)}`,
  );
  if (status === 429) throw new AiBusyError();
  throw new Error(
    "Le modèle IA est indisponible. Réessaie dans quelques secondes.",
  );
}


export function dispatch(
  msgs: Message[],
  temp = 0.7,
  maxTokens?: number,
  reasoning = false,
  jsonMode = false,
  abortSignal?: AbortSignal,
) {
  return callMistral(msgs, temp, maxTokens, reasoning, jsonMode, abortSignal);
}


export function normalizeJsonString(raw: string): string {
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];

    if (!inString) {
      out += ch;
      if (ch === '"') inString = true;
      continue;
    }

    if (escaped) {
      if ('"\\/bfnrtu'.includes(ch)) {
        out += "\\" + ch;
      } else {
        out += "\\\\" + ch;
      }
      escaped = false;
      continue;
    }

    if (ch === "\\") {
      escaped = true;
      continue;
    }

    if (ch === '"') {
      inString = false;
      out += ch;
      continue;
    }

    if (ch === "\n") {
      out += "\\n";
      continue;
    }
    if (ch === "\r") {
      out += "\\r";
      continue;
    }
    if (ch === "\t") {
      out += "\\t";
      continue;
    }

    out += ch;
  }

  if (escaped) out += "\\\\";
  return out;
}


/** Échappe les retours à la ligne / tabulations littéraux à l'intérieur des chaînes JSON */
export function escapeControlCharsInStrings(raw: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (const ch of raw) {
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
      out += ch;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    out += ch;
  }
  return out;
}


/** Échappe les guillemets non-échappés présents à l'intérieur des chaînes JSON
 * (ex: l'IA écrit un texte contenant des `"` littéraux, qui terminent la chaîne
 * prématurément). Heuristique : un `"` n'est considéré comme la fin réelle de
 * la chaîne que s'il est suivi (après espaces) par `,`, `:`, `}`, `]` ou la fin. */
export function escapeUnescapedQuotesInStrings(raw: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (!inString) {
      out += ch;
      if (ch === '"') inString = true;
      continue;
    }
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < raw.length && /\s/.test(raw[j])) j++;
      const next = raw[j];
      if (
        next === undefined ||
        next === "," ||
        next === ":" ||
        next === "}" ||
        next === "]"
      ) {
        inString = false;
        out += ch;
      } else {
        out += '\\"';
      }
      continue;
    }
    out += ch;
  }
  return out;
}


/** Commandes LaTeX dont le début ressemble à un échappement JSON (tabulation, retour chariot, saut de ligne, saut de page,
 * retour arrière) : sans cette protection, la commande « times » devenait une tabulation suivie de « imes » dans les
 * retours de l'IA. */
export const LATEX_LOOKALIKES = /(?<!\\)\\(times|text|textbf|theta|tan|tau|to|triangle|top|frac|dfrac|tfrac|forall|beta|bar|binom|begin|boldsymbol|bullet|right|rho|rightarrow|neq|ne|nu|nabla|neg|not|notin)(?![A-Za-z])/g;


export function parseJSON(raw: string): unknown {
  raw = raw.replace(LATEX_LOOKALIKES, "\\\\$1");
  try {
    return JSON.parse(raw);
  } catch {
    try {
      return JSON.parse(normalizeJsonString(raw));
    } catch {
      try {
        return JSON.parse(raw.replace(/(?<!\\)\\(?!["\\/bfnrtu])/g, "\\\\"));
      } catch {
        try {
          return JSON.parse(escapeControlCharsInStrings(raw));
        } catch {
          try {
            return JSON.parse(
              escapeControlCharsInStrings(
                raw.replace(/(?<!\\)\\(?!["\\/bfnrtu])/g, "\\\\"),
              ),
            );
          } catch {
            try {
              return JSON.parse(
                escapeUnescapedQuotesInStrings(
                  escapeControlCharsInStrings(raw),
                ),
              );
            } catch {
              try {
                return JSON.parse(
                  escapeUnescapedQuotesInStrings(
                    escapeControlCharsInStrings(
                      raw.replace(/(?<!\\)\\(?!["\\/bfnrtu])/g, "\\\\"),
                    ),
                  ),
                );
              } catch (e) {
                throw new Error(
                  `JSON invalide reçu de l'IA : ${(e as Error).message}`,
                );
              }
            }
          }
        }
      }
    }
  }
}


export async function repairStructuredJSON(
  raw: string,
  systemPrompt: string,
  prompt: string,
  temperature: number,
  maxTokens: number,
): Promise<string> {
  const repairSystem = `${systemPrompt}

TU ES UN ASSISTANT JSON.
Ta réponse précédente n'était pas du JSON valide.
Tu dois maintenant renvoyer UNIQUEMENT un OBJET JSON valide, sans texte avant ni après, sans balises markdown, sans explication.
Conserve exactement le même contenu mathématique et les mêmes balises HTML que possible ; corrige seulement l'échappement JSON et les erreurs de format.
Si le texte invalide ne contient pas encore de JSON, reconstruis-le comme un JSON valide correspondant à la demande initiale.`;

  const repairUser = `Demande initiale :
${prompt}

Sortie invalide à corriger :
${raw}

Retourne uniquement le JSON valide correspondant à la demande initiale.`;

  return dispatch(
    [
      { role: "system", content: repairSystem },
      { role: "user", content: repairUser },
    ],
    Math.min(temperature, 0.2),
    maxTokens,
    false,
    true,
  );
}
