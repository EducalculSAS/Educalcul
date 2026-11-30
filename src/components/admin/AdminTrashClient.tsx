"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import TrashPanel from "@/components/admin/TrashPanel";
import Emblem3D from "@/components/Emblem3D";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { TRASH_RETENTION_DAYS, type TrashArea } from "@/lib/trash";

const AREAS: { id: TrashArea; label: string }[] = [
  { id: "courses", label: "Cours" },
  { id: "exercises", label: "Exercices" },
  { id: "quizzes", label: "Quiz" },
];

/** Page « Corbeille » du menu admin : une corbeille par rubrique (cours, exercices, quiz), tout est récupérable 30 jours. */
export default function AdminTrashClient() {
  const [area, setArea] = useState<TrashArea>("exercises");
  const [counts, setCounts] = useState<Partial<Record<TrashArea, number>>>({});

  // Compteurs des trois rubriques, pour voir d'un coup d'œil où se trouvent les éléments supprimés.
  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      AREAS.map(async ({ id }) => {
        try {
          const res = await fetch(`/api/admin/trash?area=${id}&count=1`);
          if (res.ok) return [id, ((await res.json()) as { count: number }).count] as const;
        } catch {
          /* compteur facultatif */
        }
        return null;
      }),
    ).then((entries) => {
      if (cancelled) return;
      setCounts((c) => ({ ...c, ...Object.fromEntries(entries.filter((e): e is readonly [TrashArea, number] => e !== null)) }));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const onCountChange = useCallback((n: number) => setCounts((c) => (c[area] === n ? c : { ...c, [area]: n })), [area]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Trash2}
        title="Corbeille"
        subtitle={`Cours, exercices et quiz supprimés : récupérables pendant ${TRASH_RETENTION_DAYS} jours`}
      />

      <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-[var(--greek-blue)] flex items-center gap-2">
              <Emblem3D kind="inbox" size={28} float={false} />
              Éléments supprimés
            </h2>
            <p className="text-sm text-gray-500">Choisis la rubrique, puis restaure ou supprime pour toujours.</p>
          </div>
          <GlassSegmentedControl
            size="sm"
            options={AREAS.map(({ id, label }) => ({ id, label: counts[id] ? `${label} (${counts[id]})` : label }))}
            value={area}
            onChange={(v) => setArea(v as TrashArea)}
          />
        </div>
        <TrashPanel key={area} area={area} onCountChange={onCountChange} />
      </div>
    </div>
  );
}
