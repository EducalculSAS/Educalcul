"use client";

import { formatEuros } from "@/lib/seo/pricing";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import LoaderDots from "@/components/LoaderDots";
import { useToast } from "@/components/Toast";

type Quote = { eligible: boolean; refundCents: number; planName: string; deadline: string };

const longDay = (date: string) => new Date(date).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", year: "numeric" });

/** Confirmation de la rétractation (voir src/lib/withdrawal.ts). Aucune case à cocher : la loi interdit de la compliquer. */
export default function WithdrawalDialog({ authEmail, onWithdrawn, onClose }: {
  authEmail: string | null;
  onWithdrawn: () => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  // undefined : en cours de chargement. Le montant n'est calculé qu'à l'ouverture.
  const [quote, setQuote] = useState<Quote | null | undefined>(undefined);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    fetch("/api/parent/withdrawal")
      .then((r) => (r.ok ? r.json() : null))
      .then((q) => setQuote(q?.eligible ? q : null))
      .catch(() => setQuote(null));
  }, []);

  const withdraw = async () => {
    setWithdrawing(true);
    try {
      const res = await fetch("/api/parent/withdrawal", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toastError(data.error || "La rétractation n'a pas pu être enregistrée.");
        return;
      }
      toastSuccess("Rétractation enregistrée. Un accusé de réception vous a été envoyé par email.");
      onWithdrawn();
      router.refresh();
    } catch {
      toastError("Erreur réseau : vérifiez votre connexion puis réessayez.");
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <GlassDialog
      title="Se rétracter du contrat"
      onClose={() => !withdrawing && onClose()}
      footer={
        <>
          <GlassButton onClick={onClose} variant="ghost" size="sm" disabled={withdrawing}>Annuler</GlassButton>
          <GlassButton onClick={withdraw} variant="danger" size="sm" disabled={!quote || withdrawing}>
            {withdrawing ? <LoaderDots /> : <Undo2 className="w-4 h-4" />}
            Confirmer la rétractation
          </GlassButton>
        </>
      }
    >
      {quote === undefined ? (
        <div className="flex justify-center py-6"><LoaderDots /></div>
      ) : !quote ? (
        <p className="text-sm text-[var(--text-muted)]">Impossible de calculer le remboursement pour le moment. Réessayez plus tard ou écrivez au support.</p>
      ) : (
        <div className="space-y-3 text-sm text-[var(--text-dark)]">
          <p>Vous vous rétractez de votre abonnement <strong>{quote.planName}</strong> ({authEmail}).</p>
          <ul className="space-y-1.5 text-[var(--text-muted)] list-disc pl-5">
            <li>L’abonnement est arrêté immédiatement, aucun nouveau prélèvement n’aura lieu.</li>
            <li>
              {quote.refundCents
                ? <>Remboursement de <strong className="text-[var(--greek-blue)]">{formatEuros(quote.refundCents / 100)} €</strong> au prorata de la période non utilisée, sous 5 à 10 jours ouvrés.</>
                : "Aucun montant n'a été prélevé : il n'y a rien à rembourser."}
            </li>
            <li>Votre compte et la progression de vos enfants sont conservés.</li>
          </ul>
          <p className="text-xs text-[var(--text-muted)]">Possible jusqu’au {longDay(quote.deadline)}, sans justification. Un accusé de réception vous sera envoyé par email.</p>
        </div>
      )}
    </GlassDialog>
  );
}
