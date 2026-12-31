"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import GlassButton from "@/components/ui/GlassButton";
import GlassCloseButton from "@/components/ui/GlassCloseButton";
import Navbar from "@/components/Navbar";
import AdminMessages from "@/components/AdminMessages";
import HeaderStrip from "@/components/HeaderStrip";
import ParentOnboarding from "@/components/onboarding/ParentOnboarding";
import ChildSeatNotice from "@/components/parent/ChildSeatNotice";
import type { FamilySeats } from "@/lib/access/childSeatsStore";
import dynamic from "next/dynamic";

const GuidedTour = dynamic(() => import("@/components/tour/GuidedTour"), { ssr: false });

/**
 * Coquille de l'espace parent. L'identité, le rôle et l'abonnement sont déjà vérifiés par le layout serveur
 * (src/app/parent/layout.tsx) : la page s'affiche directement. Reste ici ce qui n'a de sens que dans le navigateur :
 * la présence en ligne, la présentation de première connexion et le bandeau de renouvellement d'un compte dont l'abonnement est terminé.
 */
export default function ParentShell({
  children,
  authId,
  firstName,
  showOnboarding: showOnboardingInitial,
  showTour,
  subscription,
  seats,
}: {
  children: React.ReactNode;
  authId: string;
  firstName: string;
  showOnboarding: boolean;
  /** Tutoriel guidé pas encore fait : il démarre une fois les conditions d'utilisation acceptées. */
  showTour: boolean;
  subscription: "ok" | "past_due" | "ended";
  seats: FamilySeats | null;
}) {
  const pathname = usePathname();
  const [showOnboarding, setShowOnboarding] = useState(showOnboardingInitial);

  // Abonnement terminé ou échu : l'espace parent reste ouvert (le compte repasse simplement aux droits de la formule
  // gratuite, partout contrôlés côté serveur). Avant, chaque page renvoyait vers l'abonnement au bout d'une seconde,
  // y compris en impersonation : un parent ne pouvait plus voir ni ses enfants ni son profil.
  const showRenewBanner = subscription !== "ok" && pathname !== "/parent/subscription";
  // Masqué pour la session une fois fermé (rappel discret, pas un mur).
  const [renewDismissed, setRenewDismissed] = useState(false);
  useEffect(() => { try { if (sessionStorage.getItem("renew-banner-dismissed")) setRenewDismissed(true); } catch {} }, []);

  return (
    <div className="min-h-screen bg-[var(--greek-cream)]">
      <Navbar />
      <main>
        <AdminMessages />
        {showRenewBanner && !renewDismissed && (
          <HeaderStrip>
            <div role="status" className="mx-auto max-w-3xl flex items-center gap-3 renew-banner rounded-2xl sm:rounded-full border border-[rgba(197,161,72,0.35)] pl-4 pr-1.5 py-1.5 shadow-md">
              <p className="text-xs sm:text-sm text-[var(--greek-blue)] flex-1 min-w-0">
                <strong>{subscription === "past_due" ? "Paiement à régler." : "Abonnement terminé."}</strong> {seats?.blocked.length
                  ? <span>{seats.needsChoice ? "La formule Découverte ne comprend pas tous vos enfants : choisissez qui garde l'accès." : "La formule Découverte ne comprend pas tous vos enfants : les autres sont en pause."}</span>
                  : <><span className="hidden sm:inline">Vos enfants ont accès à la formule Découverte en attendant.</span><span className="sm:hidden">Formule Découverte en attendant.</span></>}
              </p>
              <GlassButton href="/parent/subscription" variant="navy" size="sm" className="whitespace-nowrap">{subscription === "past_due" ? "Régler" : "Renouveler"}</GlassButton>
              <GlassCloseButton onClick={() => { setRenewDismissed(true); try { sessionStorage.setItem("renew-banner-dismissed", "1"); } catch {} }} aria-label="Masquer" size="sm" />
            </div>
          </HeaderStrip>
        )}
        {seats && !showOnboarding && <ChildSeatNotice key={seats.blocked.join(",")} seats={seats} />}
        {children}
      </main>
      {showOnboarding && <ParentOnboarding firstName={firstName} authId={authId} onComplete={() => setShowOnboarding(false)} />}
      {!showOnboarding && showTour && <GuidedTour role="parent" />}
    </div>
  );
}
