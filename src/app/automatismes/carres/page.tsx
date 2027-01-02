import PublicShell, { mentalMathMetadata } from "@/components/mentalMath/PublicShell";
import { TexText } from "@/components/mentalMath/Tex";
import PrintButton from "@/components/mentalMath/PrintButton";
import { PowersList } from "@/components/mentalMath/NumberLists";
import { PublicSection } from "@/components/public/PublicPage";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { PAGE_NAMES, PAGE_PATHS } from "@/lib/mentalMath/pageTexts";

export const revalidate = 21600;

export async function generateMetadata() {
  return mentalMathMetadata((await loadMentalMathSettings()).pages.carres, PAGE_PATHS.carres);
}

export default async function SquaresPage() {
  const { pages } = await loadMentalMathSettings();
  return (
    <PublicShell text={pages.carres} path={PAGE_PATHS.carres} crumbs={[{ name: PAGE_NAMES.carres, href: PAGE_PATHS.carres }]} learningType="Fiche de référence">
      <PublicSection tight title="Les carrés de 1 à 30">
        <PowersList power={2} max={30} />
        <div className="flex justify-center mt-4"><PrintButton label="Imprimer la liste" /></div>
      </PublicSection>
      <PublicSection tight title="Des carrés aux racines carrées">
        <div className="max-w-3xl mx-auto space-y-3 text-sm leading-relaxed text-gray-600">
          <p><TexText>La liste se lit dans les deux sens : 13² = 169, donc √169 = 13. C’est ce qui permet de conclure un calcul avec le théorème de Pythagore sans calculatrice.</TexText></p>
          <p><TexText>Pour un nombre qui finit par 5, une astuce : on multiplie le nombre de dizaines par le suivant, puis on écrit 25. Pour 35², 3 × 4 = 12, donc 1 225.</TexText></p>
        </div>
      </PublicSection>
    </PublicShell>
  );
}
