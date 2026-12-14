"use client";

import { useMemo, useState } from "react";
import { Table2, Shapes, Pencil, X } from "lucide-react";
import TableEditorModal from "./TableEditorModal";
import { decodeJsxSpec } from "@/lib/jsxFigure";
import EduFigEditor from "./EduFigEditor";
import { findEduFigs } from "@/lib/figures/render";

const FIGURE_RE = /<figure class="course-figure course-figure-jsx">[\s\S]*?<\/figure>/g;

/** Les figures libres déjà présentes dans un contenu (leur spécification est dans l'attribut data-jsx-spec). */
function findFigures(content: string) {
  const out: { html: string; caption: string; data: Record<string, unknown> }[] = [];
  for (const match of content.matchAll(FIGURE_RE)) {
    const attr = /data-jsx-spec="([^"]*)"/.exec(match[0])?.[1];
    const spec = decodeJsxSpec(attr ? attr.replace(/&quot;/g, '"').replace(/&amp;/g, "&") : null);
    if (!spec) continue;
    const { type: _type, ...data } = spec;
    void _type;
    out.push({ html: match[0], caption: spec.caption, data });
  }
  return out;
}

export default function ContentInsertToolbar({
  onInsert,
  level,
  content,
  onReplace,
}: {
  onInsert: (html: string) => void;
  level?: string;
  /** Contenu actuel : permet de retrouver les figures déjà insérées pour les modifier ou les retirer. */
  content?: string;
  onReplace?: (next: string) => void;
}) {
  const [showTable, setShowTable] = useState(false);
  const [showEduFig, setShowEduFig] = useState(false);
  const [editingEdu, setEditingEdu] = useState<number | null>(null);
  const figures = useMemo(() => (content ? findFigures(content) : []), [content]);
  const eduFigs = useMemo(() => (content ? findEduFigs(content) : []), [content]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowTable(true)}
          className="px-2 py-1 text-xs rounded-lg border border-[rgba(197,161,72,0.3)] text-gray-500 hover:bg-amber-50 flex items-center gap-1"
        >
          <Table2 size={12} /> Tableau
        </button>
        <button
          type="button"
          onClick={() => setShowEduFig(true)}
          className="px-2 py-1 text-xs rounded-lg border border-[var(--greek-blue)] bg-[var(--greek-blue)] text-white hover:opacity-90 flex items-center gap-1 font-semibold"
        >
          <Shapes size={12} /> Figure
        </button>
        {eduFigs.map((f, index) => (
          <span key={`edu-${index}`} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 text-[11px] rounded-lg bg-blue-50 border border-blue-200 text-gray-600">
            Figure {index + 1}{f.fig.caption ? ` : ${f.fig.caption.slice(0, 24)}` : ""}
            <button type="button" aria-label="Modifier la figure" className="p-0.5 hover:text-blue-600" onClick={() => setEditingEdu(index)}><Pencil size={11} /></button>
            <button type="button" aria-label="Retirer la figure" className="p-0.5 hover:text-red-600" onClick={() => content && onReplace?.(content.replace(f.html, ""))}><X size={11} /></button>
          </span>
        ))}

        {figures.map((figure, index) => (
          <span key={index} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 text-[11px] rounded-lg bg-amber-50 border border-[rgba(197,161,72,0.3)] text-gray-600">
            Ancienne figure {index + 1} (à remplacer){figure.caption ? ` : ${figure.caption.slice(0, 24)}` : ""}
            <button
              type="button"
              aria-label="Retirer la figure"
              className="p-0.5 hover:text-red-600"
              onClick={() => content && onReplace?.(content.replace(figure.html, ""))}
            >
              <X size={11} />
            </button>
          </span>
        ))}
      </div>

      <TableEditorModal
        isOpen={showTable}
        onClose={() => setShowTable(false)}
        onInsert={(html) => onInsert(html)}
        level={level}
      />
      {showEduFig && <EduFigEditor statement={content} onClose={() => setShowEduFig(false)} onInsert={(html) => onInsert(html)} />}
      {editingEdu !== null && eduFigs[editingEdu] && (
        <EduFigEditor
          initial={eduFigs[editingEdu].fig}
          statement={content}
          onClose={() => setEditingEdu(null)}
          onInsert={(html) => content && onReplace?.(content.replace(eduFigs[editingEdu].html, html))}
        />
      )}
    </>
  );
}
