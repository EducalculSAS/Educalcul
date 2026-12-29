/**
 * Encadrés « Méthode » des leçons, mis en forme à l'affichage (la base n'est pas modifiée) : couleur à part, et une
 * ligne par étape quand « 1. … 2. … 3. … » est écrit d'un seul tenant.
 */
const BLOCK = /<blockquote class="(course-callout[^"]*)">(\s*<strong>\s*Méthode[\s\S]*?)<\/blockquote>/g;
// Mis de côté avant de chercher les numéros : formules, code et balises.
const OPAQUE = /\$\$[\s\S]*?\$\$|\$[^$\n]+\$|`[^`]*`|<code\b[\s\S]*?<\/code>|<[^>]+>/g;
// Un numéro d'étape ouvre le paragraphe ou suit une ponctuation : « = 2. » ou « 3,5 » n'en sont pas.
const MARKER = /(^|[.;:!?…](?:\s|&nbsp;)+)(\d{1,2})[.)](?:\s|&nbsp;)+(?=[\p{L}«(\u0000])/gu;

export function formatMethodBlocks(html: string): string {
  return html.replace(BLOCK, (_whole, classes: string, inner: string) => {
    let next = 1;
    const body = inner.replace(/<p>([\s\S]*?)<\/p>/g, (paragraph, content: string) => {
      const kept: string[] = [];
      const masked = content.replace(OPAQUE, (m) => `\u0000${kept.push(m) - 1}\u0000`);
      const cuts: number[] = [];
      let expected = next;
      for (const m of masked.matchAll(MARKER)) {
        if (Number(m[2]) !== expected) continue;
        cuts.push(m.index + m[1].length);
        expected++;
      }
      // Un « 1. » isolé n'est pas une liste d'étapes.
      if (expected < 3) return paragraph;
      next = expected;
      const restore = (s: string) => s.trim().replace(/\u0000(\d+)\u0000/g, (_m, i: string) => kept[Number(i)]);
      const lead = restore(masked.slice(0, cuts[0]));
      const steps = cuts.map((at, i) => `<span class="method-step">${restore(masked.slice(at, cuts[i + 1]))}</span>`);
      return `<p>${lead}${steps.join("")}</p>`;
    });
    return `<blockquote class="${classes} course-callout-method">${body}</blockquote>`;
  });
}
