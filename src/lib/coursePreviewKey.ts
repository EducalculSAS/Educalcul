/** Aperçu admin d'un cours : la position reste dans ce navigateur, sous cette clé (null hors aperçu).
 * Le contenu d'aperçu n'a pas d'identifiant : son absence compte donc comme « preview ». */
export function coursePreviewKey(courseId: string | number | undefined, title: string): string | null {
  return !courseId || courseId === "preview" ? `apercu-cours:${title}` : null;
}
