import { guessLanguage, type CodeLanguage } from "@/lib/codeLanguages";

const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

/** Contenu d'une figure « programme » d'un cours (voir renderAlgoSandbox) : code, langage et légende. */
export function parseSandbox(html: string): { code: string; language: CodeLanguage; readOnly: boolean; caption: string } {
  const code = decode(html.match(/<textarea[^>]*>([\s\S]*?)<\/textarea>/)?.[1] ?? "");
  const other = html.match(/class="algo-sandbox-readonly">\(([^,)]*)/)?.[1].trim().toLowerCase();
  const caption = html.match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1].trim() ?? "";
  if (other === undefined) return { code, language: "python", readOnly: false, caption };
  const language = other === "javascript" || other === "scratch" || other === "python" ? other : guessLanguage("", code) === "scratch" ? "scratch" : "algo";
  return { code, language, readOnly: true, caption };
}
