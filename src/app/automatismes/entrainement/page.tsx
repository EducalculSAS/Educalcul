import PublicShell, { mentalMathMetadata } from "@/components/mentalMath/PublicShell";
import Trainer from "@/components/mentalMath/Trainer";
import { PublicSection } from "@/components/public/PublicPage";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { activeLevels } from "@/lib/mentalMath/settings";
import { PAGE_NAMES, PAGE_PATHS } from "@/lib/mentalMath/pageTexts";
import LevelList from "@/components/mentalMath/LevelList";

export const revalidate = 21600;

export async function generateMetadata() {
  return mentalMathMetadata((await loadMentalMathSettings()).pages.entrainement, PAGE_PATHS.entrainement);
}

export default async function TrainingPage() {
  const settings = await loadMentalMathSettings();
  const levels = activeLevels(settings);
  return (
    <PublicShell text={settings.pages.entrainement} path={PAGE_PATHS.entrainement} crumbs={[{ name: PAGE_NAMES.entrainement, href: PAGE_PATHS.entrainement }]} learningType="Exercices">
      <PublicSection tight title="À toi de calculer">
        <Trainer levels={levels} start={levels[0]?.level ?? ""} />
      </PublicSection>
      <PublicSection tight title="Ce qu'on travaille, classe par classe">
        <LevelList levels={levels} />
      </PublicSection>
    </PublicShell>
  );
}
