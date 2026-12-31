import { decodeEntities } from "@/lib/ai/structuredMath";

// Pas de coupe à N caractères : elle tranchait les formules. L'affichage limite déjà à deux lignes.
export const plainExcerpt = (html: unknown) =>
  decodeEntities(String(html ?? "").replace(/<figure[\s\S]*?<\/figure>/g, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
