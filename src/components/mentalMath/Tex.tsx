import katex from "katex";
import "katex/dist/katex.min.css";
import { splitFormulas, toTex } from "@/lib/mentalMath/tex";

const html = (latex: string) => katex.renderToString(latex, { throwOnError: false, strict: false });

/** Une écriture mathématique en LaTeX. */
export default function Tex({ children, className }: { children: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: html(toTex(children)) }} />;
}

/** Une phrase dont seules les formules passent en LaTeX. */
export function TexText({ children }: { children: string }) {
  const parts = splitFormulas(children);
  return (
    <>
      {parts.map((part, i) => {
        // La virgule ou la parenthèse qui suit une formule ne part pas seule à la ligne.
        const tail = /^[,.)»]*/.exec(parts[i + 1] ?? "")![0];
        if (i % 2) return <span key={i} className="whitespace-nowrap"><Tex>{part}</Tex>{tail}</span>;
        return i ? part.replace(/^[,.)»]*/, "") : part;
      })}
    </>
  );
}
