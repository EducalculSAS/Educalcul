"use client";

import { useState } from "react";

/** Item d'accordéon local (pas d'état partagé entre questions) pour la
 * mini-FAQ de /tarifs — isolé en client island, le texte reste défini et
 * rendu depuis la page serveur. */
export default function TarifsFaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="overflow-hidden border-b border-[var(--greek-border)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-4 px-1 py-4 text-left transition-colors hover:bg-[rgba(197,161,72,0.03)]"
      >
        <span className="font-[family-name:var(--font-display)] font-semibold text-sm" style={{ color: "var(--greek-blue)" }}>{question.replace(/ (?=[?!:])/g, "\u00a0")}</span>
        <span
          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-lg font-light transition-transform duration-300"
          style={{ background: "rgba(197,161,72,0.10)", color: "var(--greek-gold)", transform: open ? "rotate(45deg)" : "rotate(0deg)" }}
        >+</span>
      </button>
      {/* Grille 0fr/1fr : aucune hauteur maximale, une longue réponse était coupée sur téléphone. */}
      <div className={`grid transition-[grid-template-rows] duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <p className="px-1 pb-4 text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{answer}</p>
        </div>
      </div>
    </div>
  );
}
