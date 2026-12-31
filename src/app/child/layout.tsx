import type { Metadata } from "next";
import Emblem3D from "@/components/Emblem3D";
import Navbar from "@/components/Navbar";
import { ReactNode } from "react";

import { AITutorProvider } from "@/contexts/AITutorContext";
import AITutor from "@/components/child/AITutor";
import PresenceTracker from "@/components/PresenceTracker";
import AdminMessages from "@/components/AdminMessages";
import ChildOnboardingWrapper from "@/components/onboarding/ChildOnboardingWrapper";
import ChildGradeChoiceModal from "@/components/child/ChildGradeChoiceModal";
import QuietGuard from "@/components/child/QuietGuard";
import ContentShield from "@/components/child/ContentShield";
import { isFeatureEnabled } from "@/lib/featureFlags";
import { getContentAccess } from "@/lib/access/content";
import { getAccount } from "@/lib/access/account";
import AccessPaused from "@/components/child/AccessPaused";
import { getServerUser } from "@/lib/supabase/server";
import { getChildPrefs, isQuietNow } from "@/lib/studentStats";

// Espace connecté : jamais indexé (le contenu est privé).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};


export default async function ChildLayout({ children }: { children: ReactNode }) {
  // Bulle Calia masquée si l'admin a coupé l'assistante (cache de 10 s).
  // Plage de repos fixée par le parent (ex. pas d'écran après 21 h) : l'espace élève se ferme le temps de la plage.
  const [caliaOn, user] = await Promise.all([isFeatureEnabled("calia_chat"), getServerUser()]);
  // La plupart des pages en ont besoin : lancé ici, le résultat est prêt (et partagé) quand la page démarre.
  if (user?.role === "child") void getContentAccess(user.authId).catch(() => {});
  const prefs = user?.role === "child" ? await getChildPrefs(user.id) : null;
  const quiet = prefs ? isQuietNow(prefs) : false;
  const account = user?.role === "child" ? await getAccount(user.authId) : null;
  if (account?.blocked) return <AccessPaused planName={account.planName.split(" - ")[0]} />;

  return (
    <AITutorProvider>
      <Navbar />
      {user?.role === "child" && <QuietGuard quiet={quiet} />}
      {quiet && prefs ? (
        <main className="pt-[64px] min-h-screen bg-[var(--greek-blue)] text-white flex items-center justify-center px-6">
          <div className="max-w-md text-center py-24">
            <div className="mb-6"><Emblem3D kind="moon" size={112} /></div>
            <h1 className="text-3xl font-[family-name:var(--font-display)] font-bold mb-3">C&apos;est l&apos;heure de te reposer</h1>
            <p className="opacity-90 mb-2">
              Educalcul est fermé de {prefs.quiet.start} à {prefs.quiet.end}, comme tes parents l&apos;ont prévu.
            </p>
            <p className="opacity-70 text-sm">Reviens après {prefs.quiet.end} : tes exercices t&apos;attendent.</p>
          </div>
        </main>
      ) : (
        <>
          <PresenceTracker />
          <ChildOnboardingWrapper />
          <ChildGradeChoiceModal />
          <ContentShield />
          <main className="min-h-screen bg-[var(--greek-cream)]">
            <AdminMessages />
            {children}
          </main>
          {caliaOn && <AITutor />}
        </>
      )}
    </AITutorProvider>
  );
}
