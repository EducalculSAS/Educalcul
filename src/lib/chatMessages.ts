export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export const MAX_MESSAGE_CHARS = 2_000;

export const clip = (s: string | undefined, max: number) => (s && s.length > max ? `${s.slice(0, max)}…` : s ?? "");

/** Messages d'une discussion envoyés par le navigateur : rôles permis seulement, taille bornée (coût de l'IA). */
export function cleanChatMessages(raw: unknown): ChatMessage[] {
  return (Array.isArray(raw) ? raw : [])
    .filter((m): m is ChatMessage => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && !!m.content.trim())
    .map((m) => ({ role: m.role, content: clip(m.content, MAX_MESSAGE_CHARS) }));
}
