"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Clock, CreditCard } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import WithdrawalDialog from "@/components/parent/WithdrawalDialog";
import LoaderDots from "@/components/LoaderDots";
import SectionTitle from "@/components/SectionTitle";
import { useToast } from "@/components/Toast";
import { openBillingPortal } from "@/lib/billingPortal";
import type { CurrentSubscription } from "@/components/parent/SubscriptionClient";

const day = (date: string) => new Date(date).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });

/** L'abonnement en cours : échéance, portail Stripe et résiliation. */
export default function CurrentSubscriptionCard({ currentPlan, planName, canWithdraw, authEmail, onResume }: {
  currentPlan: CurrentSubscription | null;
  planName: string;
  /** Décidé par le serveur : moins de 14 jours après la souscription. */
  canWithdraw: boolean;
  authEmail: string | null;
  onResume: () => void;
}) {
  const router = useRouter();
  const { error: toastError } = useToast();
  const [opening, setOpening] = useState(false);
  const portalOpened = useRef(false);
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  // Le bouton disparaît dès la rétractation, sans attendre la relecture de la page.
  const [withdrawnId, setWithdrawnId] = useState<string | null>(null);

  // De retour du portail : la page relit l'abonnement sans se recharger.
  useEffect(() => {
    const refresh = () => {
      if (portalOpened.current && document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);

  const openPortal = async () => {
    setOpening(true);
    const { opened, error } = await openBillingPortal();
    if (opened) portalOpened.current = true;
    if (error) toastError(error);
    setOpening(false);
  };

  const end = currentPlan?.current_period_end;
  const withdrawable = canWithdraw && currentPlan?.stripe_subscription_id !== withdrawnId;

  return (
    <>
    <div data-tour="subscription" className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-6 mb-8">
      <SectionTitle emblem="crown">Mon abonnement</SectionTitle>
      {opening ? (
        <div className="flex justify-center py-4"><LoaderDots /></div>
      ) : (
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            {currentPlan?.ended_at ? (
              <p className="font-bold text-[var(--greek-blue)] text-lg">Formule Découverte (gratuite)</p>
            ) : (
              <p className="text-gray-600">
                Plan actuel : <span className="font-bold text-[var(--greek-blue)] text-lg">{planName}</span>
              </p>
            )}
            {end && !currentPlan?.cancel_at_period_end && (
              <p className="text-sm text-gray-500 flex items-center mt-1">
                <Clock className="w-4 h-4 mr-1" />
                Renouvellement le : {day(end)}
              </p>
            )}
            {end && currentPlan?.cancel_at_period_end && (
              <p className="text-sm text-red-500 flex items-center mt-1">
                <AlertTriangle className="w-4 h-4 mr-1" />
                Se termine le : {day(end)}
              </p>
            )}
            {currentPlan?.ended_at && (
              <p className="text-sm text-gray-500 mt-1">
                Votre abonnement {currentPlan.ended_plan_name} s&apos;est terminé le {day(currentPlan.ended_at)}.
              </p>
            )}
            {currentPlan?.status === "past_due" && (
              <p className="text-sm text-red-500 flex items-center mt-1 font-semibold">
                <AlertTriangle className="w-4 h-4 mr-1" />
                Échec du paiement, mettez à jour votre moyen de paiement
              </p>
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {currentPlan?.ended_at && (
              <GlassButton onClick={onResume} variant="navy" size="sm" className="whitespace-nowrap">Reprendre mon abonnement</GlassButton>
            )}
            {currentPlan?.stripe_customer_id && (
              <GlassButton onClick={() => openPortal()} variant={currentPlan.ended_at ? "outline" : "navy"} size="sm" className="whitespace-nowrap">
                <CreditCard className="w-4 h-4" />
                {currentPlan.status === "past_due" ? "Mettre à jour mon paiement" : currentPlan.ended_at ? "Mes factures" : "Gérer votre abonnement"}
              </GlassButton>
            )}
            {withdrawable && (
              <GlassButton onClick={() => setWithdrawalOpen(true)} variant="outline" size="sm" className="whitespace-nowrap">Se rétracter du contrat</GlassButton>
            )}
          </div>
        </div>
      )}
    </div>
    {withdrawalOpen && withdrawable && (
      <WithdrawalDialog
        authEmail={authEmail}
        onWithdrawn={() => { setWithdrawalOpen(false); setWithdrawnId(currentPlan?.stripe_subscription_id ?? null); }}
        onClose={() => setWithdrawalOpen(false)}
      />
    )}
    </>
  );
}
