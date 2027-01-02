import PublicShell, { mentalMathMetadata } from "@/components/mentalMath/PublicShell";
import PrintButton from "@/components/mentalMath/PrintButton";
import PrimeTester from "@/components/mentalMath/PrimeTester";
import { PrimeGrid } from "@/components/mentalMath/NumberLists";
import { PublicSection } from "@/components/public/PublicPage";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { PAGE_NAMES, PAGE_PATHS } from "@/lib/mentalMath/pageTexts";
import { primesUpTo } from "@/lib/mentalMath/numbers";

export const revalidate = 21600;

export async function generateMetadata() {
  return mentalMathMetadata((await loadMentalMathSettings()).pages.premiers, PAGE_PATHS.premiers);
}

export default async function PrimesPage() {
  const { pages } = await loadMentalMathSettings();
  const primes = primesUpTo(1000);
  return (
    <PublicShell text={pages.premiers} path={PAGE_PATHS.premiers} crumbs={[{ name: PAGE_NAMES.premiers, href: PAGE_PATHS.premiers }]} learningType="Fiche de référence">
      <PublicSection tight title="Ce nombre est-il premier ?">
        <PrimeTester />
      </PublicSection>
      <PublicSection tight title="De 1 à 200" intro="Les nombres premiers sont en bleu : c'est le résultat du crible d'Ératosthène, qui barre les multiples de 2, puis de 3, de 5, de 7, de 11 et de 13.">
        <PrimeGrid />
        <div className="flex justify-center mt-4"><PrintButton label="Imprimer la grille" /></div>
      </PublicSection>
      <PublicSection tight title={`Les ${primes.length} nombres premiers jusqu'à 1 000`}>
        <p className="max-w-3xl mx-auto text-sm leading-7 text-gray-600 tabular-nums text-center">{primes.join(" · ")}</p>
      </PublicSection>
    </PublicShell>
  );
}
