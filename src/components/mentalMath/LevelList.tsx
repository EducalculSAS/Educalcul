import { skillLabel } from "@/lib/mentalMath/kinds";
import type { LevelSkills } from "@/lib/mentalMath/settings";
import { getCatalogLevelLabel } from "@/lib/constants";
import { TexText } from "./Tex";

/** Ce qui se travaille classe par classe, écrit en toutes lettres (lisible par les moteurs). */
export default function LevelList({ levels }: { levels: LevelSkills[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {levels.map(({ level, skills }) => (
        <section key={level} id={level} className="border-t-2 border-[var(--greek-gold)] pt-4">
          <h3 className="text-lg font-bold text-[var(--greek-blue)] mb-2">Automatismes en {getCatalogLevelLabel(level)}</h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
            {skills.map((s) => <li key={s.id}><TexText>{skillLabel(s)}</TexText></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
