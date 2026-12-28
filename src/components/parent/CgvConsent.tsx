"use client";

import GlassCheckbox from "@/components/ui/GlassCheckbox";

/** Accord demandé avant tout paiement ; le serveur le vérifie aussi (create-checkout-session). Jamais coché d'avance. */
export default function CgvConsent({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-start justify-center gap-3 cursor-pointer text-sm text-gray-500">
      <GlassCheckbox checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5" />
      <span>
        J&apos;accepte les{" "}
        <a href="/cgv" target="_blank" className="font-semibold underline text-[var(--greek-blue)]">CGV</a>{" "}
        et je demande l&apos;accès immédiat au service.
      </span>
    </label>
  );
}
