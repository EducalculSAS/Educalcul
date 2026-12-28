"use client";

import { useRouter } from "next/navigation";
import GlassChoice from "@/components/ui/GlassChoice";
import Emblem3D from "@/components/Emblem3D";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import { SCHOOL_LEVELS, getLevelLabel } from "@/lib/constants";
import { EXPERTES_LEVEL, hasSpecialtyChoice } from "@/lib/specialties";

/**
 * Niveaux visibles par un élève : sa classe principale + des niveaux en plus
 * (ex. revoir la Première spé en Terminale), attribués ici — en général sur
 * demande d'un parent. L'option maths expertes apparaît aussi ici quand
 * l'élève l'a choisie.
 */
export default function ChildLevelsCard({
  userId, gradeLevel, initialExtras, specialtiesChosenAt, onDone,
}: {
  userId: number;
  gradeLevel: string | null;
  initialExtras: string[];
  specialtiesChosenAt: string | null;
  onDone: (type: "success" | "error", text: string) => void;
}) {
  const router = useRouter();
  const [extras, setExtras] = useState<string[]>(initialExtras);
  const [saved, setSaved] = useState<string[]>(initialExtras);
  const [saving, setSaving] = useState(false);
  const dirty = extras.slice().sort().join() !== saved.slice().sort().join();

  const toggle = (level: string) =>
    setExtras((l) => (l.includes(level) ? l.filter((x) => x !== level) : [...l, level]));

  const save = async () => {
    const previous = saved;
    setSaving(true);
    setSaved(extras); // les boutons disparaissent tout de suite
    try {
      const res = await fetch(`/api/admin/user-detail?id=${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ extra_levels: extras }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Enregistrement impossible");
      setExtras(data.extra_levels ?? extras);
      setSaved(data.extra_levels ?? extras);
      onDone("success", "Niveaux visibles mis à jour.");
      router.refresh();
    } catch (e) {
      setSaved(previous);
      onDone("error", (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-5">
      <h2 className="text-xl font-bold text-[var(--greek-blue)] mb-1 flex items-center gap-2">
        <Emblem3D kind="cap" size={28} float={false} /> Niveaux visibles
      </h2>
      <p className="text-xs text-gray-500 mb-3">
        Classe principale : <strong className="text-[var(--greek-blue)]">{gradeLevel ? getLevelLabel(gradeLevel) : "-"}</strong>.
        {hasSpecialtyChoice(gradeLevel) && (specialtiesChosenAt ? " Spécialités confirmées." : " Spécialités pas encore choisies (demandées à la prochaine connexion).")}
        {" "}Cochez les niveaux à afficher en plus.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {SCHOOL_LEVELS.filter((l) => l.value !== gradeLevel).map((l) => {
          const on = extras.includes(l.value);
          return (
            <GlassChoice
              key={l.value}
              onClick={() => toggle(l.value)}
              aria-pressed={on} tone={on ? "on" : "idle"} className="px-3.5 py-1.5 text-xs font-semibold">
              {l.label}
              {l.value === EXPERTES_LEVEL && on ? " · option" : ""}
            </GlassChoice>
          );
        })}
      </div>
      {dirty && (
        <div className="mt-3 flex justify-end gap-2">
          <GlassButton size="sm" variant="ghost" onClick={() => setExtras(saved)}>Annuler</GlassButton>
          <GlassButton size="sm" variant="navy" onClick={save} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Enregistrer
          </GlassButton>
        </div>
      )}
    </div>
  );
}
