import { isStructuredLatexValid, normalizeStructuredLatex, sanitizeStructuredText } from "@/lib/ai/structuredContent";
import { escapeHtml } from "@/lib/htmlEscape";

// À part de compiler.ts : le tableau de Calia écrit des formules dans le lecteur de cours sans charger tout le moteur de figures.
export function readableMathFallback(latex: string): string {
  return sanitizeStructuredText(latex.replace(/\\([A-Za-z]+)/g, "$1"));
}

export function compileDisplayMath(latex: string, fallbackText?: string): string {
  const normalized = normalizeStructuredLatex(latex);
  if (isStructuredLatexValid(normalized)) {
    return `<p>$$${normalized}$$</p>`;
  }
  const fallback = sanitizeStructuredText(fallbackText) || readableMathFallback(normalized);
  return fallback ? `<p>${escapeHtml(fallback)}</p>` : "";
}
