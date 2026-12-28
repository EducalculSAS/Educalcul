"use client";

import GlassButton from "@/components/ui/GlassButton";
import { useState } from "react";
import { renderLatexInHTML } from "@/lib/katexLoader";
import { renderMathGraphPlaceholders } from "@/lib/mathGraph";
import TableEditorModal from "./TableEditorModal";
import GraphEditorModal from "./GraphEditorModal";

export default function SingleBlockEditor({
  type,
  content,
  onChange,
}: {
  type: "table" | "graph";
  content: string;
  onChange: (html: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-2">
      {content?.trim() ? (
        <div
          className="latex-content border border-[rgba(197,161,72,0.15)] rounded-lg p-3 bg-gray-50 overflow-x-auto overflow-y-hidden"
          dangerouslySetInnerHTML={{ __html: renderLatexInHTML(renderMathGraphPlaceholders(content || "")) }}
        />
      ) : (
        <p className="text-sm text-gray-400 italic">
          {type === "table" ? "Aucun tableau défini." : "Aucun graphique défini."}
        </p>
      )}
      <GlassButton size="sm" variant="outline" onClick={() => setModalOpen(true)}>{content?.trim()
? type === "table" ? "Modifier le tableau" : "Modifier le graphique"
: type === "table" ? "Créer un tableau" : "Créer un graphique"}</GlassButton>

      {modalOpen && type === "table" && (
        <TableEditorModal
          isOpen={true}
          onClose={() => setModalOpen(false)}
          onInsert={(html) => onChange(html)}
        />
      )}

      {modalOpen && type === "graph" && (
        <GraphEditorModal
          isOpen={true}
          onClose={() => setModalOpen(false)}
          onInsert={(html) => onChange(html)}
        />
      )}
    </div>
  );
}
