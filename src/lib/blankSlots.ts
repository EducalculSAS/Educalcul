// Formules et code : un « [...] » y garde son sens (intervalle, liste), ce n'est pas un trou.
const PROTECTED_OR_HOLE = /(```[\s\S]*?```|`[^`\n]{1,120}?`|\$\$[\s\S]*?\$\$|\$[^$\r\n]+?\$|\\\[[\s\S]*?\\\]|\\\([^\r\n]*?\\\))|\[\.\.\.\]/g;

/** Trous d'un texte, protégés du rendu LaTeX : « {{2}} » devient « ⟦2⟧ », et chaque « [...] » est numéroté dans l'ordre. */
export function tokenizeSlots(html: string): string {
  let n = 0;
  return html
    .replace(/\{\{(\d+)\}\}/g, "⟦$1⟧")
    .replace(PROTECTED_OR_HOLE, (_match, kept?: string) => kept ?? `⟦${++n}⟧`);
}
