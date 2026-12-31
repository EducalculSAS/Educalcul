"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useToast } from "@/components/Toast";
import { getSignupSession, clearSignupSession, type SignupData } from "@/lib/signupSession";

/** Retour de Stripe Checkout (?success=1) : crée le compte d'une nouvelle inscription, ou relit l'abonnement. */
export function useCheckoutReturn(isNewSignup: boolean, signupData: SignupData | null) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { error: toastError, success: toastSuccess } = useToast();

  // Tant que l'inscription se termine, la page ne doit pas reproposer de créer le compte ni de payer.
  const [failed, setFailed] = useState(false);
  const finishing = isNewSignup && searchParams.get("success") === "1" && !!searchParams.get("session_id") && !failed;

  // Sync subscription after Stripe checkout
  useEffect(() => {
    const success = searchParams.get("success");
    const sessionId = searchParams.get("session_id");
    if (success !== "1") return;
    // Passage à la formule gratuite d'un abonné : pas de session Stripe, il ne reste qu'à confirmer.
    if (!sessionId) {
      if (!isNewSignup) {
        toastSuccess("Changement de formule enregistré.");
        router.replace("/parent/subscription");
      }
      return;
    }

    (async () => {
      try {
        // NEW SIGNUP FLOW
        if (isNewSignup && signupData) {
          const cleanup = () => clearSignupSession();

          // Plan gratuit : rien à frauder, le compte est créé directement.
          if (sessionId === "free") {
            const { data: { user: currentUser } } = await supabase.auth.getUser();
            const { data: { session: currentSession } } = await supabase.auth.getSession();
            // La session active dans ce navigateur n'est le compte qu'on est
            // en train de creer QUE si son email correspond (cas Google
            // OAuth, deja authentifie avant cette derniere etape) — sinon
            // c'est une session sans rapport qu'il ne faut pas faire passer
            // pour "le compte existant" aupres de la route de creation.
            const isSameSignup = currentUser?.email === signupData.email;
            const createUserRes = await fetch("/api/auth/create-account", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(isSameSignup && currentSession ? { Authorization: `Bearer ${currentSession.access_token}` } : {}),
              },
              body: JSON.stringify({ ...signupData, sessionId, existingAuthId: isSameSignup ? currentUser!.id : null }),
            });
            if (createUserRes.ok) {
              cleanup();
              // Le mot de passe choisi ne survit jamais a la navigation
              // window.location.href faite par RecapClient (perte du module
              // JS pendingSignupPassword, meme en rechargement same-origin) :
              // signupData.password est donc TOUJOURS undefined ici, pour le
              // plan gratuit comme pour le paiement reel -- inutile de tenter
              // signInWithPassword. Seul le cas Google OAuth (isSameSignup)
              // a deja une session valide et peut aller direct au dashboard ;
              // sinon on renvoie vers la connexion avec un message clair au
              // lieu de rediriger vers /parent/dashboard sans session (ce qui
              // echouait silencieusement sur /auth/connexion).
              if (isSameSignup) {
                router.replace("/parent/dashboard");
              } else {
                toastSuccess("Compte créé. Confirmez votre adresse avec le lien reçu par e-mail, puis connectez-vous.");
                router.replace("/auth/connexion");
              }
            } else {
              const failure = await createUserRes.json().catch(() => ({}));
              toastError(failure.error || "Le compte n'a pas pu être créé. Réessayez dans quelques minutes.");
              setFailed(true);
            }
            return;
          }

          // Paiement Stripe réel : le webhook crée le compte une fois le
          // paiement confirmé — on attend juste que ce soit fait. On vérifie
          // par authId (fiable), pas par email (modifiable sur la page Stripe).
          const pendingAuthId = (await getSignupSession()).pendingAuthId;
          const { data: { user: liveUserForStatus } } = await supabase.auth.getUser();
          const statusQuery = pendingAuthId
            ? `authId=${encodeURIComponent(pendingAuthId)}`
            : liveUserForStatus
            ? `authId=${encodeURIComponent(liveUserForStatus.id)}`
            : null; // sans identifiant de compte : pas d'attente (voir /api/auth/signup-status)

          let ready = false;
          const deadline = Date.now() + 20000;
          while (statusQuery && Date.now() < deadline) {
            const res = await fetch(`/api/auth/signup-status?${statusQuery}`);
            const json = await res.json().catch(() => null);
            if (json?.ready) { ready = true; break; }
            await new Promise(r => setTimeout(r, 1500));
          }
          if (!ready) {
            toastError("Paiement reçu. La finalisation prend plus de temps que prévu : vérifiez vos e-mails dans quelques minutes.");
            return;
          }

          // Le mot de passe choisi n'est jamais persiste au-dela de la
          // creation du compte (voir pendingSignupPassword.ts) : apres
          // l'aller-retour cross-origin vers Stripe Checkout, signupData.password
          // est TOUJOURS undefined ici pour une inscription email/mot de passe
          // fraiche -- il n'y a jamais eu de reconnexion automatique possible
          // dans ce cas. Sans session deja valide, rediriger vers
          // /parent/dashboard ferait juste echouer silencieusement
          // l'utilisateur sur /auth/connexion : on l'y envoie directement,
          // avec un message clair.
          const { data: { user: currentUser } } = await supabase.auth.getUser();
          cleanup();
          if (!currentUser) {
            toastSuccess("Paiement confirmé. Confirmez votre adresse avec le lien reçu par e-mail, puis connectez-vous.");
            router.replace("/auth/connexion");
            return;
          }
          router.replace("/parent/dashboard");
          return;
        }

        // NORMAL FLOW
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const res = await fetch("/api/parent/sync-subscription", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, authId: user.id }),
        });
        if (res.ok) toastSuccess("Votre abonnement est à jour.");
        else toastError("La mise à jour de votre abonnement n'a pas abouti. Rechargez la page dans quelques minutes.");
        router.replace("/parent/subscription");
      } catch (error) {
        console.error("Error syncing subscription:", error);
        toastError("La finalisation n'a pas abouti. Rechargez la page.");
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- les fonctions de notification sont stables ; l'effet ne doit réagir qu'à la navigation
  }, [searchParams, isNewSignup, signupData, router]);

  return finishing;
}
