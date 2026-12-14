import Anthropic from "@anthropic-ai/sdk";

/**
 * Génération de contenu (cours, exercices, quiz) par Claude Haiku 5.5, quand ANTHROPIC_API_KEY est renseignée.
 *
 * Coût réduit sans perdre en qualité :
 *  - la consigne système (règles, catalogue des figures EduFig, contrat JSON) est identique d'un appel à l'autre : elle
 *    est mise en cache (point de cache explicite), les appels suivants la relisent à 10 % du prix ;
 *  - l'effort de réflexion suit l'appel : élevé pour rédiger et relire, faible pour les petits appels (plan d'angles) ;
 *  - pas de température ni d'autres réglages d'échantillonnage (refusés par ce modèle).
 * La réponse est rendue dans l'enveloppe { choices: [{ message, finish_reason }] } que le reste du code sait déjà lire.
 *
 * Option « Orchestrateur » (outil advisor, bêta) : ANTHROPIC_ADVISOR_MODEL=claude-opus-5-5 laisse Haiku consulter un
 * modèle plus fort en cours de rédaction. Désactivé par défaut (coût bien plus élevé, à mesurer avant).
 */

export const ANTHROPIC_DEFAULT_MODEL = "claude-haiku-5-5";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";
type OpenAIStyleMessage = { role: string; content: unknown };

export interface AnthropicConfig {
  key: string;
  model: string;
  effort: Effort;
  advisorModel: string;
}

const EFFORTS: readonly Effort[] = ["low", "medium", "high", "xhigh", "max"];

export function anthropicConfig(env: Record<string, string | undefined> = process.env): AnthropicConfig | null {
  const key = env.ANTHROPIC_API_KEY?.trim();
  if (!key) return null;
  const effort = (env.ANTHROPIC_EFFORT?.trim() || "high") as Effort;
  return {
    key,
    model: env.ANTHROPIC_MODEL?.trim() || ANTHROPIC_DEFAULT_MODEL,
    effort: EFFORTS.includes(effort) ? effort : "high",
    advisorModel: env.ANTHROPIC_ADVISOR_MODEL?.trim() || "",
  };
}

/** Petits appels (plan d'angles, classement) : peu de réflexion suffit. */
export function effortFor(maxTokens: number | undefined, reasoning: boolean, base: Effort): Effort {
  if (reasoning) return base === "low" || base === "medium" ? "high" : base;
  if (maxTokens !== undefined && maxTokens <= 3_000) return "low";
  return base;
}

/** La réflexion compte dans max_tokens : on garde la place de la réponse attendue en plus. */
export function maxTokensFor(maxTokens: number | undefined, effort: Effort): number {
  const answer = maxTokens ?? 8_000;
  const thinking = effort === "low" ? 4_000 : effort === "medium" ? 10_000 : 20_000;
  return Math.min(64_000, answer + thinking);
}

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part === "object" && (part as { type?: unknown }).type === "text" ? String((part as { text?: unknown }).text ?? "") : ""))
      .join("");
  }
  return "";
}

type UserBlock = Anthropic.Beta.Messages.BetaTextBlockParam | Anthropic.Beta.Messages.BetaImageBlockParam;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

function userBlocks(content: unknown): UserBlock[] | string {
  if (!Array.isArray(content)) return textOf(content);
  const blocks: UserBlock[] = [];
  for (const part of content as { type?: unknown; text?: unknown; image_url?: unknown }[]) {
    if (part?.type === "text" && typeof part.text === "string" && part.text) blocks.push({ type: "text", text: part.text });
    if (part?.type === "image_url" && typeof part.image_url === "string") {
      const m = /^data:([^;]+);base64,(.+)$/.exec(part.image_url);
      if (m && (IMAGE_TYPES as readonly string[]).includes(m[1])) {
        blocks.push({ type: "image", source: { type: "base64", media_type: m[1] as ImageType, data: m[2] } });
      } else if (/^https:\/\//.test(part.image_url)) {
        blocks.push({ type: "image", source: { type: "url", url: part.image_url } });
      }
    }
  }
  return blocks;
}

/** Messages au format OpenAI → consigne système (mise en cache) + messages Anthropic. */
export function toAnthropicRequest(messages: OpenAIStyleMessage[]): {
  system: Anthropic.Beta.Messages.BetaTextBlockParam[];
  messages: Anthropic.Beta.Messages.BetaMessageParam[];
} {
  const systemText = messages.filter((m) => m.role === "system").map((m) => textOf(m.content)).filter(Boolean).join("\n\n");
  const out: Anthropic.Beta.Messages.BetaMessageParam[] = [];
  for (const m of messages) {
    if (m.role === "user") out.push({ role: "user", content: userBlocks(m.content) });
    else if (m.role === "assistant") out.push({ role: "assistant", content: textOf(m.content) });
  }
  if (!out.length || out[0].role !== "user") out.unshift({ role: "user", content: "Réponds à la consigne." });
  return {
    system: systemText ? [{ type: "text", text: systemText, cache_control: { type: "ephemeral" } }] : [],
    messages: out,
  };
}

/** Compteurs cumulés (journaux, mesure du coût d'un lot). */
export const anthropicUsage = { calls: 0, input: 0, cacheWrite: 0, cacheRead: 0, output: 0 };

let client: Anthropic | null = null;
let clientKey = "";
function getClient(key: string): Anthropic {
  if (!client || clientKey !== key) {
    client = new Anthropic({ apiKey: key, maxRetries: 3, timeout: 240_000 });
    clientKey = key;
  }
  return client;
}

export type AnthropicResult = { ok: boolean; text: string; status: number; retryAfter?: string | null; provider?: string };

export async function callAnthropic(
  messages: OpenAIStyleMessage[],
  opts: { maxTokens?: number; reasoning: boolean; jsonMode: boolean; signal: AbortSignal },
  config: AnthropicConfig,
): Promise<AnthropicResult> {
  const effort = effortFor(opts.maxTokens, opts.reasoning, config.effort);
  const { system, messages: msgs } = toAnthropicRequest(messages);
  if (opts.jsonMode && system.length) {
    system.push({ type: "text", text: "Réponds uniquement avec l'objet JSON demandé, sans texte avant ni après, sans bloc Markdown." });
  }
  const useAdvisor = !!config.advisorModel && effort !== "low";
  const tools: Anthropic.Beta.Messages.BetaToolUnion[] | undefined = useAdvisor
    ? [{ type: "advisor_20260301", name: "advisor", model: config.advisorModel, max_uses: 1, caching: { type: "ephemeral" } }]
    : undefined;
  const api = getClient(config.key);
  let conversation = msgs;
  try {
    for (let round = 0; round < 3; round++) {
      const stream = api.beta.messages.stream(
        {
          model: config.model,
          max_tokens: maxTokensFor(opts.maxTokens, effort),
          system,
          messages: conversation,
          thinking: { type: "adaptive" },
          output_config: { effort },
          ...(tools ? { tools, betas: ["advisor-tool-2026-03-01"] } : {}),
        },
        { signal: opts.signal },
      );
      const message = await stream.finalMessage();
      const u = message.usage;
      anthropicUsage.calls += 1;
      anthropicUsage.input += u.input_tokens ?? 0;
      anthropicUsage.cacheWrite += u.cache_creation_input_tokens ?? 0;
      anthropicUsage.cacheRead += u.cache_read_input_tokens ?? 0;
      anthropicUsage.output += u.output_tokens ?? 0;
      if (message.stop_reason === "pause_turn") {
        conversation = [...conversation, { role: "assistant", content: message.content as Anthropic.Beta.Messages.BetaContentBlockParam[] }];
        continue;
      }
      if (message.stop_reason === "refusal") {
        console.warn(`[llm-anthropic] refus (${message.stop_details?.category ?? "sans catégorie"}), repli`);
        return { ok: false, text: "refusal", status: 422, provider: "anthropic" };
      }
      const text = message.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
      const finish = message.stop_reason === "max_tokens" ? "length" : "stop";
      if (!text && finish !== "length") return { ok: false, text: "réponse vide", status: 502, provider: "anthropic" };
      const envelope = { choices: [{ finish_reason: finish, message: { role: "assistant", content: text } }] };
      return { ok: true, text: JSON.stringify(envelope), status: 200, provider: "anthropic" };
    }
    return { ok: false, text: "pause_turn répétés", status: 502, provider: "anthropic" };
  } catch (error) {
    if (opts.signal.aborted) throw error;
    if (error instanceof Anthropic.APIError) {
      const status = typeof error.status === "number" ? error.status : 502;
      if (status === 401 || status === 403) console.error(`[llm-anthropic] clé refusée (${status})`);
      else console.warn(`[llm-anthropic] erreur ${status} : ${error.message.slice(0, 300)}`);
      return { ok: false, text: error.message, status, retryAfter: error.headers?.get?.("retry-after") ?? null, provider: "anthropic" };
    }
    console.warn("[llm-anthropic] échec réseau", error);
    return { ok: false, text: "network", status: 503, provider: "anthropic" };
  }
}
