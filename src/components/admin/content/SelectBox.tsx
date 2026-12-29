import { plainMath } from "@/lib/plainMath";
import GlassCheckbox from "@/components/ui/GlassCheckbox";

/** Case en haut à gauche d'une fiche. Le clic ne doit pas ouvrir la fiche en dessous. */
export default function SelectBox({ title, checked, onToggle }: { title: string; checked: boolean; onToggle: () => void }) {
  return (
    <label className="absolute left-0 top-0 z-10 cursor-pointer p-2.5" onClick={(e) => e.stopPropagation()}>
      <GlassCheckbox large checked={checked} onChange={onToggle} aria-label={`Sélectionner ${plainMath(title)}`} />
    </label>
  );
}
