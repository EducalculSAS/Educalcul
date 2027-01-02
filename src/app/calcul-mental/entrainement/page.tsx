import PublicShell, { mentalMathMetadata } from "@/components/mentalMath/PublicShell";
import Trainer from "@/components/mentalMath/Trainer";
import { PublicSection } from "@/components/public/PublicPage";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { enabledThemes } from "@/lib/mentalMath/settings";
import { THEMES } from "@/lib/mentalMath/themes";
import { PAGE_NAMES, PAGE_PATHS } from "@/lib/mentalMath/pageTexts";
import { getCatalogLevelLabel } from "@/lib/constants";

export const revalidate = 21600;

export async function generateMetadata() {
  return mentalMathMetadata((await loadMentalMathSettings()).pages.entrainement, PAGE_PATHS.entrainement);
}

export default async function TrainingPage() {
  const settings = await loadMentalMathSettings();
  const themes = enabledThemes(settings);
  return (
    <PublicShell text={settings.pages.entrainement} path={PAGE_PATHS.entrainement} crumbs={[{ name: PAGE_NAMES.entrainement, href: PAGE_PATHS.entrainement }]} learningType="Exercices">
      <PublicSection tight title="À toi de calculer">
        <Trainer themes={themes} />
      </PublicSection>
      <PublicSection tight title="Les thèmes et leurs classes">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {themes.map((id) => (
            <div key={id} className="border-t-2 border-[var(--greek-gold)] pt-4">
              <h3 className="text-lg font-bold text-[var(--greek-blue)]">{THEMES[id].label}</h3>
              <p className="text-sm text-gray-600">{THEMES[id].description} Exemple : {THEMES[id].example}.</p>
              <p className="text-xs text-gray-500 mt-1">{settings.themes[id].levels.map(getCatalogLevelLabel).join(", ")}</p>
            </div>
          ))}
        </div>
      </PublicSection>
    </PublicShell>
  );
}
