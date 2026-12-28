"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import CountBadge from "@/components/ui/CountBadge";
import GlassDialog from "@/components/ui/GlassDialog";
import TrashPanel from "@/components/admin/TrashPanel";
import { TRASH_AREA_LABELS, type TrashArea } from "@/lib/trash";

/** Bouton « Corbeille » d'une page admin (cours, exercices ou quiz) : ouvre la corbeille de la rubrique dans une fenêtre. */
export default function TrashButton({ area, onRestored }: { area: TrashArea; onRestored: () => void }) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState<number | null>(null);

  const loadCount = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/trash?area=${area}&count=1`);
      if (res.ok) setCount(((await res.json()) as { count: number }).count);
    } catch {
      /* le compteur est un confort : la fenêtre reste utilisable sans lui */
    }
  }, [area]);

  useEffect(() => {
    void loadCount();
  }, [loadCount]);

  return (
    <>
      <GlassButton size="sm" variant="ghost" onClick={() => setOpen(true)}>
        <Trash2 size={16} />
        Corbeille
        <CountBadge count={count ?? 0} label="éléments dans la corbeille" />
      </GlassButton>
      {open && (
        <GlassDialog
          wide
          title={`Corbeille : ${TRASH_AREA_LABELS[area]}`}
          onClose={() => setOpen(false)}
          footer={
            <GlassButton size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Fermer
            </GlassButton>
          }
        >
          <TrashPanel area={area} onRestored={onRestored} onCountChange={setCount} />
        </GlassDialog>
      )}
    </>
  );
}
