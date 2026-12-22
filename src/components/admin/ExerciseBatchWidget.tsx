"use client";

import CheckMark from "@/components/ui/CheckMark";
import { useCallback, useEffect, useState } from "react";
import { useVisiblePolling } from "@/lib/useVisiblePolling";
import { Layers, Loader2, X, AlertTriangle } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import ExerciseBatchModal from "@/components/admin/ExerciseBatchModal";

interface Summary { batchId: string; total: number; done: number; errors: number; active: number }

const HIDDEN_KEY = "edu-exercise-batch-hidden";
const readHidden = () => { try { return localStorage.getItem(HIDDEN_KEY); } catch { return null; } };

/**
 * Pastille unique d'un lot d'exercices (en haut à droite de l'admin, à côté des générations) : l'avancement du lot
 * entier au lieu d'une notification par exercice. Un clic ouvre la fenêtre du lot ; une fois le lot fini, on peut la
 * masquer. Le lot tourne sur le serveur, la pastille ne fait que lire son état.
 */
export default function ExerciseBatchWidget() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [hidden, setHidden] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => { setHidden(readHidden()); }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/ai/exercise/batch?summary=1");
      if (!res.ok) return;
      setSummary((await res.json()) as Summary | null);
    } catch { /* réseau : prochain tour */ }
  }, []);

  // Sondage économe : seulement onglet visible (un onglet admin oublié ne coûte plus rien), toutes les 8 s tant qu'un lot
  // tourne, toutes les 90 s sinon. Chaque appel lance deux fonctions Vercel (garde admin + lecture), d'où ce soin.
  const running = (summary?.active ?? 0) > 0;
  useVisiblePolling(load, running ? 8_000 : 90_000, { immediate: true });

  if (!summary) return null;
  if (!running && hidden === summary.batchId) return open ? <ExerciseBatchModal initialBatchId={summary.batchId} onClose={() => setOpen(false)} /> : null;

  return (
    <>
      <div className="flex items-center gap-1">
        <GlassButton variant="outline" size="sm" onClick={() => setOpen(true)}>
          {running ? (
            <Loader2 size={16} className="animate-spin text-[var(--greek-gold)]" />
          ) : summary.errors ? (
            <AlertTriangle size={16} className="text-amber-500" />
          ) : (
            <CheckMark size={16} className="" />
          )}
          <Layers size={14} className="text-[var(--greek-blue)]" />
          {running ? `Lot d'exercices : ${summary.done}/${summary.total}` : `Lot terminé : ${summary.done}/${summary.total}`}
        </GlassButton>
        {!running && (
          <GlassIconButton
            icon={X}
            color="gray"
            size="sm"
            aria-label="Masquer"
            onClick={() => { try { localStorage.setItem(HIDDEN_KEY, summary.batchId); } catch { /* stockage indisponible */ } setHidden(summary.batchId); }}
          />
        )}
      </div>
      {open && <ExerciseBatchModal initialBatchId={summary.batchId} onClose={() => setOpen(false)} />}
    </>
  );
}
