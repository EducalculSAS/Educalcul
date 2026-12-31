"use client";

import { useState } from "react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import LoaderDots from "@/components/LoaderDots";
import { useToast } from "@/components/Toast";
import { formatEuros } from "@/lib/seo/pricing";
import { periodSuffix } from "@/lib/billingPeriods";

export type Offer = {
  name: string;
  price: number;
  interval: string;
  /** Jours d'essai accordés par le serveur (0 : aucun). */
  trialDays: number;
  /** Ce qui désigne la formule pour create-checkout-session. */
  body: { planId: number };
};

/** Récapitulatif et accord avant Stripe : la seule fenêtre entre le choix d'une formule payante et le paiement. */
export default function CheckoutDialog({ offer, user, replaces, losesFreeDays, freeDays, discount, onClose }: {
  offer: Offer;
  user: { id: string; email: string | null };
  /** Le parent a déjà un abonnement : la nouvelle formule le remplace. */
  replaces: boolean;
  /** Essai ou accès offert en cours : ce qu'il en reste disparaît. */
  losesFreeDays: boolean;
  freeDays: number;
  discount: number;
  onClose: () => void;
}) {
  const { error: toastError } = useToast();
  const [paying, setPaying] = useState(false);
  // Même arrondi au centime que le serveur.
  const price = `${formatEuros(Math.round(offer.price * (100 - discount)) / 100)} €`;
  const trial = offer.trialDays + freeDays > 0;

  const pay = async () => {
    setPaying(true);
    try {
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...offer.body, userId: user.id, email: user.email }),
      });
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      console.error("Erreur lors de la création de la session:", data.error);
    } catch (error) {
      console.error("Erreur:", error);
    }
    toastError("Une erreur est survenue. Veuillez réessayer.");
    setPaying(false);
  };

  return (
    <GlassDialog
      title={replaces ? "Changer de formule" : "Votre commande"}
      onClose={() => !paying && onClose()}
      footer={
        <>
          <GlassButton onClick={onClose} variant="ghost" size="sm" disabled={paying}>Annuler</GlassButton>
          <GlassButton onClick={pay} variant="navy" size="sm" disabled={paying}>
            {paying ? <LoaderDots /> : trial ? `Commencer l'essai, puis payer ${price}` : `Payer ${price}`}
          </GlassButton>
        </>
      }
    >
      <div className="space-y-3 text-sm text-[var(--text-muted)]">
        <p>
          <strong className="text-[var(--greek-blue)] text-base">{offer.name}</strong> : <strong>{price}</strong> {periodSuffix(offer.interval)}
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Renouvellement automatique jusqu’à résiliation.</li>
          {offer.trialDays > 0 && <li>{offer.trialDays} jours d’essai gratuit : rien n’est prélevé avant la fin de l’essai.</li>}
          {freeDays > 0 && <li>Parrainage : {freeDays} jours offerts, ajoutés avant le premier prélèvement.</li>}
          {discount > 0 && <li>Réduction de {discount} % appliquée : {price} au lieu de {formatEuros(offer.price)} €.</li>}
          {replaces && <li>La nouvelle formule démarre tout de suite et remplace l’ancienne. La période déjà payée n’est pas remboursée.</li>}
          {losesFreeDays && <li>Les jours gratuits qu’il vous reste sont perdus{trial ? "." : " : le premier prélèvement a lieu tout de suite."}</li>}
        </ul>
        <p className="text-xs text-gray-500">
          En payant, vous demandez l’accès immédiat au service (<a href="/cgv" target="_blank" className="underline">CGV</a>).
        </p>
      </div>
    </GlassDialog>
  );
}
