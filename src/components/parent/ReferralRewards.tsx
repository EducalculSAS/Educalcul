import { Gift } from "lucide-react";

/** Récompenses de parrainage en attente du prochain abonnement. */
export default function ReferralRewards({ freeDays, discount, trialEligible }: { freeDays: number; discount: number; trialEligible: boolean }) {
  return (
    <>
      {/* Parrainage reward banner (only for normal flow) */}
      {freeDays > 0 && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-2xl px-6 py-4 flex items-center gap-3">
          <Gift className="w-6 h-6 text-green-600 flex-shrink-0" />
          <div>
            <p className="font-bold text-green-800">Parrainage : {freeDays} jours offerts</p>
            <p className="text-sm text-green-700">Ils s&apos;ajouteront {trialEligible ? <>à l&apos;essai de</> : "à"} votre prochain abonnement.</p>
          </div>
        </div>
      )}

      {discount > 0 && (
        <div className="mb-6 bg-green-50 border border-green-200 rounded-2xl px-6 py-4 flex items-center gap-3">
          <Gift className="w-6 h-6 text-green-600 flex-shrink-0" />
          <div>
            <p className="font-bold text-green-800">Récompense parrainage disponible</p>
            <p className="text-sm text-green-700">Un ami a utilisé votre code. Vous bénéficiez de <strong>{discount}% de réduction</strong> sur votre prochain abonnement.</p>
          </div>
        </div>
      )}
    </>
  );
}
