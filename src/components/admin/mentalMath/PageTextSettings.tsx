"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { PAGE_KEYS, PAGE_NAMES, type PageKey, type PageText } from "@/lib/mentalMath/pageTexts";

const FIELD = "w-full rounded-xl border border-[rgba(197,161,72,0.35)] px-3 py-2 text-sm";

/** Titre, introduction et questions fréquentes de chaque page publique. Un champ laissé vide reprend le texte d'origine. */
export default function PageTextSettings({ pages, onChange }: { pages: Record<PageKey, PageText>; onChange: (pages: Record<PageKey, PageText>) => void }) {
  const [key, setKey] = useState<PageKey>("index");
  const page = pages[key];
  const set = (patch: Partial<PageText>) => onChange({ ...pages, [key]: { ...page, ...patch } });
  const setFaq = (i: number, patch: Partial<PageText["faq"][number]>) => set({ faq: page.faq.map((f, j) => (j === i ? { ...f, ...patch } : f)) });

  return (
    <div className="space-y-4">
      <GlassSegmentedControl size="sm" options={PAGE_KEYS.map((k) => ({ id: k, label: PAGE_NAMES[k] }))} value={key} onChange={(id) => setKey(id as PageKey)} />
      <label className="block">
        <span className="text-sm font-semibold text-gray-600">Titre</span>
        <input value={page.title} maxLength={120} onChange={(e) => set({ title: e.target.value })} className={FIELD} />
      </label>
      <label className="block">
        <span className="text-sm font-semibold text-gray-600">Introduction (aussi la description dans les moteurs de recherche)</span>
        <textarea value={page.intro} maxLength={600} rows={3} onChange={(e) => set({ intro: e.target.value })} className={FIELD} />
      </label>
      <p className="text-sm font-semibold text-gray-600">Questions fréquentes</p>
      {page.faq.map((f, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1 space-y-2">
            <input value={f.q} maxLength={200} aria-label={`Question ${i + 1}`} placeholder="Question" onChange={(e) => setFaq(i, { q: e.target.value })} className={FIELD} />
            <textarea value={f.a} maxLength={1000} rows={2} aria-label={`Réponse ${i + 1}`} placeholder="Réponse" onChange={(e) => setFaq(i, { a: e.target.value })} className={FIELD} />
          </div>
          <GlassIconButton icon={Trash2} color="red" aria-label={`Retirer la question ${i + 1}`} onClick={() => set({ faq: page.faq.filter((_, j) => j !== i) })} />
        </div>
      ))}
      {page.faq.length < 10 && (
        <GlassButton size="sm" variant="outline" onClick={() => set({ faq: [...page.faq, { q: "", a: "" }] })}>
          <Plus className="w-4 h-4" /> Ajouter une question
        </GlassButton>
      )}
    </div>
  );
}
