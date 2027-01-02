import PublicShell, { mentalMathMetadata, TEXT_LINK } from "@/components/mentalMath/PublicShell";
import TablesGrid from "@/components/mentalMath/TablesGrid";
import Link from "next/link";
import { PublicSection } from "@/components/public/PublicPage";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { PAGE_NAMES, PAGE_PATHS } from "@/lib/mentalMath/pageTexts";
import { range } from "@/lib/mentalMath/numbers";

export const revalidate = 21600;

export async function generateMetadata() {
  return mentalMathMetadata((await loadMentalMathSettings()).pages.tables, PAGE_PATHS.tables);
}

export default async function TablesPage() {
  const { pages, tableMax } = await loadMentalMathSettings();
  return (
    <PublicShell text={pages.tables} path={PAGE_PATHS.tables} crumbs={[{ name: PAGE_NAMES.tables, href: PAGE_PATHS.tables }]} learningType="Fiche de référence">
      <PublicSection tight title={`La grille de 1 à ${tableMax}`}>
        <TablesGrid max={tableMax} />
      </PublicSection>
      <PublicSection tight title="Une page par table" intro="Chaque table écrite en entier, avec une astuce pour la retenir et les divisions qui vont avec.">
        <nav aria-label="Tables de multiplication" className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-w-2xl mx-auto text-center">
          {range(2, tableMax).map((n) => (
            <Link key={n} href={`${PAGE_PATHS.tables}/${n}`} className={TEXT_LINK}>Table de {n}</Link>
          ))}
        </nav>
        <p className="max-w-3xl mx-auto text-sm leading-relaxed text-gray-600 mt-8">
          Deux remarques divisent presque le travail par deux : l&apos;ordre ne change rien (7 × 8 = 8 × 7), et la grille est
          symétrique par rapport à sa diagonale, où se lisent les carrés.
        </p>
      </PublicSection>
    </PublicShell>
  );
}
