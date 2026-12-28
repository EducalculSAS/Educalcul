import GlassCheckbox from "@/components/ui/GlassCheckbox";

/** Accord exigé pour créer un compte parent (e-mail ou Google) ; le serveur le revérifie et le date. */
export default function LegalConsent({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <GlassCheckbox checked={checked}
        onChange={e => onChange(e.target.checked)}
        className="mt-0.5 shrink-0"
      />
      <span className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
        J&apos;accepte les{" "}
        <a href="/cgu" target="_blank" className="font-semibold hover:underline" style={{ color: "var(--greek-blue)" }}>CGU</a>,{" "}
        les{" "}
        <a href="/cgv" target="_blank" className="font-semibold hover:underline" style={{ color: "var(--greek-blue)" }}>CGV</a>{" "}
        et la{" "}
        <a href="/politique-confidentialite" target="_blank" className="font-semibold hover:underline" style={{ color: "var(--greek-blue)" }}>Politique de confidentialité</a>
        . Je certifie être majeur et, pour les enfants que j&apos;inscris, titulaire de l&apos;autorité parentale : je consens au traitement de leurs données tel que décrit dans la Politique de confidentialité.
      </span>
    </label>
  );
}
