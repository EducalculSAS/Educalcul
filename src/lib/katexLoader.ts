"use client";

import katex from "katex";
import "katex/dist/katex.min.css";
import DOMPurify from "dompurify";
import { escapeHtml, escapeHtmlText } from "@/lib/htmlEscape";
import { sanitizeHtmlServer } from "@/lib/htmlSanitizeServer";
import { mathToReadableText, normalizeStructuredLatex } from "@/lib/ai/structuredContent";

/**
 * Renderer strict du nouveau pipeline. Il ne tente plus de reconstruire un
 * document HTML/LaTeX corrompu : les seules formules stockées sont celles que
 * le serveur a déjà validées avec KaTeX. Le repli reste cependant sûr pour les
 * feedbacks IA ou les modifications manuelles.
 */
function sanitizeHtml(html: string): string {
  if (typeof window !== "undefined" && "sanitize" in DOMPurify) {
    return DOMPurify.sanitize(html, {
      USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
      ADD_ATTR: [
        "target",
        "data-function",
        "data-xmin",
        "data-xmax",
        "data-param",
        "data-param-min",
        "data-param-max",
        "data-param-default",
        "data-caption",
        "data-vectors",
        "data-exercise-id",
        "data-ox",
        "data-oy",
        "data-ux",
        "data-uy",
        "data-vx",
        "data-vy",
        "data-ulabel",
        "data-vlabel",
        "data-show-projection",
      ],
      ADD_TAGS: ["semantics", "annotation"],
    });
  }
  // Rendu serveur (pas de navigateur pour DOMPurify) : liste de tags et d'attributs autorisés, voir htmlSanitizeServer.ts.
  return sanitizeHtmlServer(html);
}

function safeRenderMath(source: string, displayMode: boolean): string {
  const latex = normalizeStructuredLatex(source);
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: true,
      strict: false,
      output: "htmlAndMathml",
    });
  } catch {
    const readable = mathToReadableText(latex) || "Formule mathématique";
    const tag = displayMode ? "div" : "span";
    const css = displayMode
      ? "katex-fallback katex-fallback-display"
      : "katex-fallback";
    return `<${tag} class="${css}">${escapeHtml(readable)}</${tag}>`;
  }
}

// Sautés tels quels : code, SVG, balises et attributs, formules mises de côté, trous « ⟦1⟧ », entités, adresses. Sinon : un nombre
// qui n'est pas collé à une lettre (« 5e », « 3ème », « CO2 » restent intacts).
const SKIP_OR_NUMBER =
  /<(code|pre|svg|textarea|style|script|option|math)\b[\s\S]*?<\/\1>|<\/?[a-zA-Z!](?:"[^"]*"|'[^']*'|[^'">])*>|@@EDUCALCUL_KATEX_\d+@@|⟦\d+⟧|&#?\w+;|(?:https?:\/\/|www\.)[^\s<]+|(?<![\p{L}\d_])\d+(?:[.,\u00a0\u202f ]\d+)*(?![\p{L}\d_])/gu;

/** Donne aux chiffres d'un contenu la police de KaTeX, sans appeler KaTeX (classe `.ef-num` de globals.css). */
export function styleNumbers(html: string): string {
  return html.replace(SKIP_OR_NUMBER, (match) => (/^\d/.test(match) ? `<span class="ef-num">${match}</span>` : match));
}

/**
 * Rend les délimiteurs produits par le compilateur déterministe. Les
 * placeholders empêchent les expressions régulières suivantes de retraverser
 * le HTML généré par KaTeX.
 */
export function renderLatexInHTML(html: string): string {
  if (!html) return html;

  const rendered: string[] = [];
  const protect = (value: string): string => {
    const token = `@@EDUCALCUL_KATEX_${rendered.length}@@`;
    rendered.push(value);
    return token;
  };

  // La description d'une figure (JSON) peut contenir des formules dans sa légende : les rendre ici la rendrait illisible.
  const source = String(html).replace(/data-edufig="[^"]*"/g, protect);

  // Code écrit « ```python … ``` » ou « `x` » dans les énoncés : un vrai bloc de code, que les formules ne touchent pas.
  let result = source
    .replace(/```[a-zA-Z]*(?:\s|<br\s*\/?>)*([\s\S]*?)```/g, (_match, code: string) => {
      const text = code.replace(/<br\s*\/?>\n?|<\/p>\s*<p>/gi, "\n").replace(/<\/?(p|strong|em|b|i)>/gi, "").trimEnd();
      return protect(`<pre class="edu-code"><code>${text.replace(/<(?![a-zA-Z/!])|</g, "&lt;")}</code></pre>`);
    })
    .replace(/`([^`\n]{1,120}?)`/g, (_match, code: string) => protect(`<code class="edu-code-inline">${code.replace(/</g, "&lt;")}</code>`));
  result = result.replace(/\$\$([\s\S]*?)\$\$/g, (_match, math: string) =>
    protect(safeRenderMath(math, true)),
  );
  result = result.replace(/\\\[([\s\S]*?)\\\]/g, (_match, math: string) =>
    protect(safeRenderMath(math, true)),
  );
  result = result.replace(/\$([^$\r\n]+?)\$/g, (_match, math: string) =>
    protect(safeRenderMath(math, false)),
  );
  result = result.replace(/\\\(([^\r\n]*?)\\\)/g, (_match, math: string) =>
    protect(safeRenderMath(math, false)),
  );

  // Un délimiteur isolé ne doit jamais être visible, même après une édition
  // manuelle. On ne tente pas de le réparer : on le supprime simplement.
  result = styleNumbers(result.replace(/\$\$?|\\\[|\\\]|\\\(|\\\)/g, ""));

  rendered.forEach((value, index) => {
    result = result.split(`@@EDUCALCUL_KATEX_${index}@@`).join(value);
  });

  return sanitizeHtml(result);
}

/**
 * Texte saisi par un utilisateur (forum, messages à Calia) → HTML sûr : tout
 * est échappé, SAUF les formules `$…$` / `$$…$$` rendues par KaTeX et le gras
 * `**…**`. Les formules sont repérées AVANT l'échappement : échapper d'abord
 * casserait celles qui contiennent « < » ou « > » (ex. $a<0$).
 * Afficher le résultat dans un conteneur `white-space: pre-wrap`.
 */
export function renderUserText(text: string, onText: (html: string) => string = (html) => html): string {
  return String(text || "")
    .split(/(\$\$[\s\S]*?\$\$|\$[^$\r\n]+?\$)/g)
    .map((part) =>
      /^\$/.test(part)
        ? renderLatexInHTML(part)
        : onText(escapeHtmlText(part).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")),
    )
    .join("");
}

/** Comme `renderUserText`, pour un texte du site (titre, question) : les chiffres y sont stylés, pas ceux des élèves. */
export const renderContentText = (text: string): string => renderUserText(text, styleNumbers);

let autoRenderPromise: Promise<void> | null = null;

/** Charge le module auto-render installé dans le projet, sans CDN externe. */
export function ensureKatexAutoRenderLoaded(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const globalWindow = window as Window & {
    renderMathInElement?: (
      element: HTMLElement,
      options?: Record<string, unknown>,
    ) => void;
  };
  if (typeof globalWindow.renderMathInElement === "function") {
    return Promise.resolve();
  }
  if (autoRenderPromise) return autoRenderPromise;

  autoRenderPromise = import("katex/contrib/auto-render")
    .then((module) => {
      globalWindow.renderMathInElement = module.default;
    })
    .catch((error) => {
      autoRenderPromise = null;
      throw error;
    });
  return autoRenderPromise;
}
