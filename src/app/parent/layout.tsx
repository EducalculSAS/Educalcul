import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { subscriptionState } from "@/lib/subscriptionGate";
import { syncEndedSubscriptions } from "@/lib/stripeSync";
import { getFamilySeats } from "@/lib/access/childSeatsStore";
import ParentShell from "@/components/parent/ParentShell";
import ParentGuest from "@/components/parent/ParentGuest";
import Navbar from "@/components/Navbar";
import { settleProvenEmail } from "@/lib/emailVerification";
import VerifyEmailGate from "@/components/parent/VerifyEmailGate";

// Espace connecté : jamais indexé (le contenu est privé).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};


/**
 * Espace parent : identité, rôle, statut banni et abonnement sont vérifiés ICI, côté serveur, avant le premier octet
 * de HTML. Avant, tout se faisait dans le navigateur (session, profil, état d'abonnement : trois appels l'un après
 * l'autre derrière un écran de chargement), d'où l'attente puis le clignotement au chargement de chaque page parent.
 */
export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();
  // Pas de compte connecté (ou compte banni/inactif, que getServerUser écarte) : ParentGuest laisse passer le tunnel
  // d'inscription (/parent/subscription?new=true) et renvoie les autres vers la connexion.
  if (!user) {
    // Visiteur sans aucune session (aucun cookie de connexion) : redirection directe vers la connexion, sans servir une
    // page vide. Avec une session mais sans compte exploitable (banni, inactif), ParentGuest choisit l'écran adapté.
    const hasSessionCookie = (await cookies()).getAll().some((c) => c.name.startsWith("sb-"));
    const pathname = (await headers()).get("x-pathname") || "";
    if (!hasSessionCookie && pathname !== "/parent/subscription") redirect("/auth/connexion");
    return <ParentGuest>{children}</ParentGuest>;
  }
  if (user.role !== "parent") redirect("/dashboard");

  const [{ data: profile }, subscription] = await Promise.all([
    supabaseAdmin.from("users").select("first_name, email, onboarding_completed, tour_completed, email_verified_at").eq("id", user.id).maybeSingle(),
    // Un compte peut exister sans être passé par Stripe (formule gratuite) ; seul un compte « jamais abonné » (plan
    // gratuit) ou à l'abonnement actif passe, comme dans /api/user/subscription-status.
    // Échéance passée sans nouvelle de Stripe : on lui demande d'abord (rien à faire sinon).
    syncEndedSubscriptions(user.authId).then(() => subscriptionState(user.authId)),
  ]);

  // Adresse e-mail pas encore confirmée : l'espace parent reste fermé (voir src/lib/emailVerification.ts).
  if (profile && !profile.email_verified_at && !(await settleProvenEmail(user.id, user.authId))) {
    return (
      <div className="min-h-screen bg-[var(--greek-cream)]">
        <Navbar />
        <main className="pt-[64px]"><VerifyEmailGate email={profile.email || ""} /></main>
      </div>
    );
  }

  // Après la relecture Stripe ci-dessus, pour juger sur la formule à jour.
  const seats = await getFamilySeats(user.id);

  return (
    <ParentShell
      authId={user.authId}
      firstName={profile?.first_name || ""}
      showOnboarding={!profile?.onboarding_completed}
      showTour={!profile?.tour_completed}
      subscription={subscription}
      seats={seats}
    >
      {children}
    </ParentShell>
  );
}
