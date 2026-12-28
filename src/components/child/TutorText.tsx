"use client";

import { renderLatexInHTML, renderUserText } from "@/lib/katexLoader";

function assistantHtml(text: string): string {
  // Backticks contenant du LaTeX : `\frac{1}{2}` → $\frac{1}{2}$
  const withLatex = renderLatexInHTML(text.replace(/`(\\[^`]+)`/g, (_, math) => `$${math}$`));
  // Gras sans couleur forcée : la bulle a un fond sombre, le bleu marine y serait illisible.
  return withLatex.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-black">$1</strong>');
}

/**
 * Texte d'un message de Calia ou de l'élève, formules rendues. Celui de l'élève est échappé avant (comme au forum) :
 * pas de HTML injecté. Fichier à part : le moteur de formules n'est téléchargé qu'une fois la page affichée.
 */
export default function TutorText({ text, fromAssistant }: { text: string; fromAssistant: boolean }) {
  return <span dangerouslySetInnerHTML={{ __html: fromAssistant ? assistantHtml(text) : renderUserText(text) }} />;
}
