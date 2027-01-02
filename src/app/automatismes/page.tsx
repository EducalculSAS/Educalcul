import Link from "next/link";
import Emblem3D, { type EmblemKind } from "@/components/Emblem3D";
import PublicShell, { mentalMathMetadata } from "@/components/mentalMath/PublicShell";
import LevelList from "@/components/mentalMath/LevelList";
import { activeLevels } from "@/lib/mentalMath/settings";
import { PublicSection } from "@/components/public/PublicPage";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { PAGE_KEYS, PAGE_NAMES, PAGE_PATHS, type PageKey } from "@/lib/mentalMath/pageTexts";

export const revalidate = 21600;

export async function generateMetadata() {
  return mentalMathMetadata((await loadMentalMathSettings()).pages.index, PAGE_PATHS.index);
}

const EMBLEMS: Record<Exclude<PageKey, "index">, EmblemKind> = { tables: "book", carres: "puzzle", cubes: "stairs", premiers: "star", entrainement: "target" };

export default async function MentalMathHome() {
  const settings = await loadMentalMathSettings();
  const { pages } = settings;
  return (
    <PublicShell text={pages.index} path={PAGE_PATHS.index} learningType="Fiches et exercices">
      <PublicSection title="Choisis ton sujet">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {PAGE_KEYS.filter((k): k is Exclude<PageKey, "index"> => k !== "index").map((k) => (
            <Link key={k} href={PAGE_PATHS[k]} className="block border-t-2 border-[var(--greek-gold)] pt-5">
              <Emblem3D kind={EMBLEMS[k]} size={48} float={false} />
              <h3 className="text-lg font-bold text-[var(--greek-blue)] mt-2 mb-1">{PAGE_NAMES[k]}</h3>
              <p className="text-sm text-gray-500">{pages[k].intro}</p>
            </Link>
          ))}
        </div>
      </PublicSection>
      <PublicSection tight title="Ce qu'on travaille, classe par classe" intro="Le calcul mental avance petit à petit, du CP à la Terminale.">
        <LevelList levels={activeLevels(settings)} />
      </PublicSection>
      <PublicSection tight title="Pourquoi s'entraîner de tête ?">
        <p className="max-w-3xl mx-auto text-sm leading-relaxed text-gray-600">
          Un élève qui retrouve 6 × 8 sans réfléchir garde toute son attention pour le problème : choisir la bonne opération,
          poser une équation, vérifier un ordre de grandeur. Les fractions, le calcul littéral et la géométrie reposent sur ces
          automatismes. Commencez par la grille des tables, puis passez aux exercices : le niveau facile installe la méthode,
          le mode chrono la rend rapide.
        </p>
      </PublicSection>
    </PublicShell>
  );
}
