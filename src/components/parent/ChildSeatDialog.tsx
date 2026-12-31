"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import GlassButton from "@/components/ui/GlassButton";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassDialog from "@/components/ui/GlassDialog";
import LoaderDots from "@/components/LoaderDots";
import { authHeaders } from "@/lib/authHeaders";
import type { FamilySeats } from "@/lib/access/childSeatsStore";

/** Choix de l'enfant qui garde l'accès. Fermer laisse les enfants en pause. */
export default function ChildSeatDialog({ seats, onClose }: { seats: FamilySeats; onClose: () => void }) {
  const router = useRouter();
  const [chosen, setChosen] = useState<number[]>(seats.kept.filter((id) => seats.children.some((c) => c.id === id)).slice(0, seats.max));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const planName = seats.planName.split(" - ")[0];

  const toggle = (id: number) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-seats.max)));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/parent/child-seats", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ childIds: chosen }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Enregistrement impossible.");
      onClose();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Enregistrement impossible.");
      setSaving(false);
    }
  };

  return (
    <GlassDialog
      title={seats.max > 1 ? "Quels enfants gardent l'accès ?" : "Quel enfant garde l'accès ?"}
      onClose={onClose}
      footer={
        <>
          <GlassButton href="/parent/subscription" variant="ghost" size="sm" onClick={onClose}>Voir la formule Family</GlassButton>
          <GlassButton variant="navy" size="sm" onClick={save} disabled={saving || chosen.length !== seats.max}>
            {saving ? <LoaderDots /> : seats.paid ? "Confirmer définitivement" : "Confirmer"}
          </GlassButton>
        </>
      }
    >
      <p className="text-sm text-gray-600 mb-3">
        La formule {planName} comprend {seats.max} enfant{seats.max > 1 ? "s" : ""}. Les autres sont mis en pause : leurs
        progrès sont gardés et ils retrouvent tout avec la formule Family.
      </p>
      {seats.paid && <p className="text-sm font-semibold text-[var(--greek-blue)] mb-3">Ce choix est définitif tant que vous restez sur cette formule.</p>}
      <div className="flex flex-col gap-2">
        {seats.children.map((c) => (
          <GlassChoice key={c.id} shape="row" tone={chosen.includes(c.id) ? "on" : "idle"} aria-pressed={chosen.includes(c.id)} onClick={() => toggle(c.id)} className="px-4 py-3 text-sm font-semibold">
            {c.firstName}
          </GlassChoice>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-red-600 mt-3">{error}</p>}
    </GlassDialog>
  );
}
