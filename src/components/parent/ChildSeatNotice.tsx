"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import GlassButton from "@/components/ui/GlassButton";
import ChildSeatDialog from "@/components/parent/ChildSeatDialog";
import type { FamilySeats } from "@/lib/access/childSeatsStore";

/**
 * Enfants en pause : la fenêtre de choix s'ouvre seule tant qu'il n'est pas fait (pas sur la page d'abonnement, d'où
 * le parent peut reprendre Family), et le bandeau reste sur « Mes enfants ».
 */
export default function ChildSeatNotice({ seats }: { seats: FamilySeats }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(seats.needsChoice);
  if (seats.blocked.length === 0 || pathname === "/parent/subscription") return null;
  const paused = seats.children.filter((c) => seats.blocked.includes(c.id)).map((c) => c.firstName).join(", ");
  return (
    <>
      {pathname === "/parent/children" && (
        <div className="container mx-auto max-w-6xl px-4 pt-4">
          <div role="status" className="bg-white rounded-[20px] p-4 shadow-sm border border-[rgba(197,161,72,0.25)] flex flex-wrap items-center gap-3">
            <p className="text-sm text-[var(--greek-blue)] flex-1 min-w-0">
              <strong>En pause :</strong> {paused}.
            </p>
            {(seats.needsChoice || seats.canChange) && (
              <GlassButton variant="navy" size="sm" onClick={() => setOpen(true)}>{seats.needsChoice ? "Choisir" : "Changer"}</GlassButton>
            )}
          </div>
        </div>
      )}
      {open && (seats.needsChoice || seats.canChange) && <ChildSeatDialog seats={seats} onClose={() => setOpen(false)} />}
    </>
  );
}
