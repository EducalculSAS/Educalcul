import Link from "next/link";
import { notFound } from "next/navigation";
import PublicShell, { mentalMathMetadata, TEXT_LINK } from "@/components/mentalMath/PublicShell";
import TableColumn from "@/components/mentalMath/TableColumn";
import Tex, { TexText } from "@/components/mentalMath/Tex";
import PrintButton from "@/components/mentalMath/PrintButton";
import GlassButton from "@/components/ui/GlassButton";
import { PublicSection } from "@/components/public/PublicPage";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { TABLE_MAX } from "@/lib/mentalMath/settings";
import { PAGE_NAMES, PAGE_PATHS } from "@/lib/mentalMath/pageTexts";
import { tablePage } from "@/lib/mentalMath/tableTips";
import { range } from "@/lib/mentalMath/numbers";

export const revalidate = 21600;
export const dynamicParams = false;

export function generateStaticParams() {
  return range(2, TABLE_MAX).map((n) => ({ n: String(n) }));
}

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props) {
  const n = Number((await params).n);
  return mentalMathMetadata(tablePage(n), `${PAGE_PATHS.tables}/${n}`);
}

export default async function OneTablePage({ params }: Props) {
  const n = Number((await params).n);
  const { tableMax } = await loadMentalMathSettings();
  if (n > tableMax) notFound();
  const page = tablePage(n);
  const path = `${PAGE_PATHS.tables}/${n}`;
  const endings = [...new Set(range(1, 10).map((k) => (n * k) % 10))].sort();

  return (
    <PublicShell text={page} path={path} crumbs={[{ name: PAGE_NAMES.tables, href: PAGE_PATHS.tables }, { name: `Table de ${n}`, href: path }]} learningType="Fiche de référence">
      <PublicSection tight>
        <TableColumn n={n} max={tableMax} />
        <div className="flex justify-center mt-4"><PrintButton label="Imprimer la table" /></div>
      </PublicSection>
      <PublicSection tight title={`Retenir la table de ${n}`}>
        <div className="max-w-2xl mx-auto space-y-4 text-sm leading-relaxed text-gray-600">
          <p><TexText>{page.tip}</TexText></p>
          <p>
            <TexText>{`De ${n} × 1 à ${n} × 10, les résultats vont de ${n} en ${n} et ${endings.length === 10 ? "ont chacun un dernier chiffre différent" : `se terminent par ${endings.join(", ")}`}. Le carré de la table est ${n} × ${n} = ${n * n}.`}</TexText>
          </p>
          <h2 className="text-xl font-bold text-[var(--greek-blue)]">Les divisions qui vont avec</h2>
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-1 tabular-nums">
            {range(2, 10).map((k) => <li key={k}><Tex>{`${n * k} ÷ ${n} = ${k}`}</Tex></li>)}
          </ul>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 mt-8">
          {n > 2 && <Link href={`${PAGE_PATHS.tables}/${n - 1}`} className={TEXT_LINK}>Table de {n - 1}</Link>}
          <GlassButton href={PAGE_PATHS.entrainement} variant="navy" size="sm">S&apos;entraîner</GlassButton>
          {n < tableMax && <Link href={`${PAGE_PATHS.tables}/${n + 1}`} className={TEXT_LINK}>Table de {n + 1}</Link>}
        </div>
      </PublicSection>
    </PublicShell>
  );
}
