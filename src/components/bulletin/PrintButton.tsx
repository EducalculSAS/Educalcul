"use client";

import { useEffect } from "react";
import { Printer } from "lucide-react";
import { syncThemeToPath } from "@/lib/theme";
import GlassButton from "@/components/ui/GlassButton";

/** Ouvre la fenêtre d'impression du navigateur : « Enregistrer au format PDF ». */
export default function PrintButton() {
  // Sur papier, toujours en clair (y compris avec Ctrl+P) : le texte clair du mode sombre serait illisible.
  useEffect(() => {
    const light = () => document.documentElement.removeAttribute("data-theme");
    const restore = () => syncThemeToPath();
    window.addEventListener("beforeprint", light);
    window.addEventListener("afterprint", restore);
    return () => {
      window.removeEventListener("beforeprint", light);
      window.removeEventListener("afterprint", restore);
    };
  }, []);
  return (
    <GlassButton onClick={() => window.print()} variant="navy" size="sm">
      <Printer className="w-4 h-4" /> Télécharger en PDF
    </GlassButton>
  );
}
