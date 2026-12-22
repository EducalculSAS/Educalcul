/** Adresse de la miniature d'un quiz. La colonne `thumbnail_filename` contient l'adresse complète de l'image
 * (stockage Supabase) ; d'anciens quiz y gardent un simple nom de fichier de l'ancien dossier public. */
export function quizThumbnailSrc(value?: string | null): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//.test(value) || value.startsWith("/")) return value;
  return `/uploads/quiz_thumbnails/${value}`;
}
