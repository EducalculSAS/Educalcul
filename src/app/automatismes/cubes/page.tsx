import PublicShell, { mentalMathMetadata } from "@/components/mentalMath/PublicShell";
import PrintButton from "@/components/mentalMath/PrintButton";
import { PowersList } from "@/components/mentalMath/NumberLists";
import { PublicSection } from "@/components/public/PublicPage";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { PAGE_NAMES, PAGE_PATHS } from "@/lib/mentalMath/pageTexts";

export const revalidate = 21600;

export async function generateMetadata() {
  return mentalMathMetadata((await loadMentalMathSettings()).pages.cubes, PAGE_PATHS.cubes);
}

export default async function CubesPage() {
  const { pages } = await loadMentalMathSettings();
  return (
    <PublicShell text={pages.cubes} path={PAGE_PATHS.cubes} crumbs={[{ name: PAGE_NAMES.cubes, href: PAGE_PATHS.cubes }]} learningType="Fiche de référence">
      <PublicSection tight title="Les cubes de 1 à 20">
        <PowersList power={3} max={20} />
        <div className="flex justify-center mt-4"><PrintButton label="Imprimer la liste" /></div>
      </PublicSection>
      <PublicSection tight title="Volumes et sommes de cubes">
        <div className="max-w-3xl mx-auto space-y-3 text-sm leading-relaxed text-gray-600">
          <p>Un cube de 4 cm de côté contient 4³ = 64 petits cubes de 1 cm³. Doubler le côté multiplie le volume par 8, le tripler le multiplie par 27.</p>
          <p>Une curiosité à vérifier avec la liste : 1³ + 2³ + 3³ + 4³ = 100, c&apos;est le carré de 1 + 2 + 3 + 4. Cela marche quel que soit le nombre où l&apos;on s&apos;arrête.</p>
        </div>
      </PublicSection>
    </PublicShell>
  );
}
