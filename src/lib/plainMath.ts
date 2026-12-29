import { mathToReadableText } from "@/lib/ai/structuredMath";

/** Titre ou description pour les endroits en texte seul (attribut, option, e-mail) : formules lisibles, sans « $ ». */
export function plainMath(text: string | null | undefined): string {
  return (text ?? "").replace(/\$\$?([^$]+)\$\$?/g, (_, math: string) => mathToReadableText(math) || math);
}
