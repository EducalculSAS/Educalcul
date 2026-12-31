/** Ce que la démo publique de Calia montre d'après la réponse de /api/calia-demo. */
export function demoOutcome(status: number, data: { reply?: string; error?: string; limitReached?: boolean }) {
  // 403 : essais du navigateur épuisés ; 429 : trop de messages depuis cette connexion.
  if (status === 403 || status === 429) return { reply: null, limitReached: true };
  // 503 : l'IA est débordée, le serveur dit quoi faire.
  if (status === 503 && data.error) return { reply: data.error, limitReached: false };
  return { reply: data.reply || "Je n'ai pas pu te répondre, essaie à nouveau.", limitReached: !!data.limitReached };
}
