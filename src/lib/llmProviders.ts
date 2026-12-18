import { AsyncLocalStorage } from "node:async_hooks";
import { configuredBackups, type BackupProvider } from "@/lib/ai/models";
import { anthropicConfig, callAnthropic } from "@/lib/llmAnthropic";

/**
 * Aiguillage de la génération de contenu. En premier, Claude quand la clé Anthropic est renseignée
 * (llmAnthropic.ts), puis les offres gratuites compatibles OpenAI (Cerebras puis Groq). Quand l'un atteint son
 * quota (429, quota du jour, requête trop grosse), on passe au suivant ; quand tous sont indisponibles,
 * l'appelant retombe sur le modèle de conversation. Fournisseurs, modèles et variables : src/lib/ai/models.ts.
 */

export type RoutedProvider = BackupProvider;

export const configuredProviders = configuredBackups;

export function hasRoutedProviders(): boolean {
  return anthropicConfig() !== null || configuredProviders().length > 0;
}

/** Active l'aiguillage pour tous les appels IA faits pendant `fn` (génération d'exercices, relecture). */
const routeStore = new AsyncLocalStorage<true>();
export function withProviderRoute<T>(fn: () => Promise<T>): Promise<T> {
  return routeStore.run(true, fn);
}
export function providerRouteActive(): boolean {
  return routeStore.getStore() === true && hasRoutedProviders();
}

/** Fournisseur saturé → indisponible jusqu'à cette date (par instance serveur). */
const blockedUntil = new Map<string, number>();

/** Durée de mise à l'écart après un refus : Retry-After s'il est donné, une heure pour un quota du jour. */
export function cooldownMs(status: number, body: string, retryAfter: string | null): number {
  const header = Number(retryAfter);
  if (Number.isFinite(header) && header > 0) return Math.min(header * 1_000, 6 * 3_600_000);
  if (status === 429 && /per day|daily|\bTPD\b|\bRPD\b|quota/i.test(body)) return 3_600_000;
  if (status === 429) return 60_000;
  return 30_000;
}

export type RoutedResult = { ok: boolean; text: string; status: number; retryAfter?: string | null; provider?: string };

/** Attente maximale qu'un fournisseur se libère avant de retomber sur Mistral (qualité moindre). */
const MAX_ROUTE_WAIT_MS = 90_000;

export async function callRoutedProviders(
  messages: unknown[],
  opts: { temperature: number; maxTokens?: number; reasoning: boolean; jsonMode: boolean; signal: AbortSignal },
): Promise<RoutedResult | null> {
  const startedAt = Date.now();
  for (;;) {
    const result = await tryProvidersOnce(messages, opts);
    if (result) return result;
    // Tous saturés : on attend le premier qui se libère, si c'est assez proche ; sinon repli Mistral.
    const ids = [...(anthropicConfig() ? ["anthropic"] : []), ...configuredProviders().map((p) => p.id)];
    const nextFree = Math.min(...ids.map((id) => blockedUntil.get(id) ?? 0));
    const wait = nextFree - Date.now();
    if (!ids.length || wait <= 0 || Date.now() + wait - startedAt > MAX_ROUTE_WAIT_MS) return null;
    if (opts.signal.aborted) return null;
    await new Promise((resolve) => setTimeout(resolve, wait + Math.floor(Math.random() * 1_000)));
  }
}

async function tryProvidersOnce(
  messages: unknown[],
  opts: { temperature: number; maxTokens?: number; reasoning: boolean; jsonMode: boolean; signal: AbortSignal },
): Promise<RoutedResult | null> {
  const now = Date.now();
  const claude = anthropicConfig();
  if (claude && (blockedUntil.get("anthropic") ?? 0) <= now) {
    const result = await callAnthropic(messages as { role: string; content: unknown }[], opts, claude);
    if (result.ok) return result;
    // Refus ponctuel ou réponse vide : on laisse le fournisseur suivant répondre sans écarter Claude.
    if (result.status === 401 || result.status === 403) blockedUntil.set("anthropic", Date.now() + 3_600_000);
    else if (result.status === 429 || result.status >= 500) {
      blockedUntil.set("anthropic", Date.now() + cooldownMs(result.status, result.text, result.retryAfter ?? null));
    }
  }
  for (const p of configuredProviders()) {
    if ((blockedUntil.get(p.id) ?? 0) > now) continue;
    // gpt-oss raisonne avant de répondre : son raisonnement compte dans max_tokens, d'où la marge.
    const body: Record<string, unknown> = {
      model: p.model,
      messages,
      temperature: opts.temperature,
      reasoning_effort: opts.reasoning ? "high" : "medium",
      ...(opts.maxTokens ? { max_tokens: opts.maxTokens + (opts.reasoning ? 12_000 : 6_000) } : {}),
    };
    if (opts.jsonMode && p.jsonObject) body.response_format = { type: "json_object" };
    let resp: Response;
    try {
      resp = await fetch(p.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.key}` },
        body: JSON.stringify(body),
        signal: opts.signal,
      });
    } catch (err) {
      if (opts.signal.aborted) throw err;
      blockedUntil.set(p.id, Date.now() + 30_000);
      continue;
    }
    const text = await resp.text();
    if (resp.ok) {
      // Réponse sans contenu (raisonnement seul, coupé par max_tokens) : on tente le fournisseur suivant.
      try {
        const parsed = JSON.parse(text) as { choices?: { message?: { content?: unknown } }[] };
        const content = parsed.choices?.[0]?.message?.content;
        if (typeof content === "string" && content.trim()) return { ok: true, text, status: resp.status, provider: p.id };
      } catch { /* réponse illisible : fournisseur suivant */ }
      continue;
    }
    // Trop gros pour le quota par minute (413), quota (429) ou panne (5xx) : fournisseur suivant.
    if (resp.status === 413) { blockedUntil.set(p.id, Date.now() + 60_000); continue; }
    if (resp.status === 429 || resp.status >= 500) {
      blockedUntil.set(p.id, Date.now() + cooldownMs(resp.status, text, resp.headers.get("retry-after")));
      continue;
    }
    // Clé refusée : on écarte le fournisseur pour une heure et on le signale dans les journaux.
    if (resp.status === 401 || resp.status === 403) {
      console.error(`[llm-route] ${p.id} : clé refusée (${resp.status})`);
      blockedUntil.set(p.id, Date.now() + 3_600_000);
      continue;
    }
    console.warn(`[llm-route] ${p.id} erreur ${resp.status} : ${text.slice(0, 300)}`);
    blockedUntil.set(p.id, Date.now() + 30_000);
  }
  return null;
}
