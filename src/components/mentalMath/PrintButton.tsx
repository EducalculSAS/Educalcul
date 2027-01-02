"use client";

import { Printer } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";

/** Imprime le seul bloc `.print-sheet` de la page (règle dans globals.css). */
export default function PrintButton({ label = "Imprimer" }: { label?: string }) {
  return (
    <GlassButton onClick={() => window.print()} variant="outline" size="sm">
      <Printer className="w-4 h-4" /> {label}
    </GlassButton>
  );
}
