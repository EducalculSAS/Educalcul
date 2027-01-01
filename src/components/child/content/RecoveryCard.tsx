import { RotateCcw, BookOpen } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import MathText from "@/components/MathText";
import type { RecoveryOffer } from "@/lib/recovery";

/** Après un raté : la variante ou le contenu similaire qui permet de le rattraper, sinon le cours à revoir. */
export default function RecoveryCard({ offer, kind }: { offer: RecoveryOffer; kind: "exercice" | "quiz" }) {
  return (
    <div className="space-y-2 text-center">
      <GlassButton href={offer.href} variant="navy" fullWidth className="font-bold text-base">
        {offer.title ? <><RotateCcw className="w-4 h-4" /> Rattraper</> : <><BookOpen className="w-4 h-4" /> Revoir le cours</>}
      </GlassButton>
      <p className="text-xs text-gray-500">
        {offer.variant
          ? <>Les questions de {kind === "quiz" ? "ce quiz" : "cet exercice"} avec d&apos;autres nombres : réussis-les du premier coup et ce raté comptera comme réussi. Une seule chance.</>
          : offer.title
          ? <>Réussis « <MathText text={offer.title} /> » du premier coup : ce raté comptera comme réussi. Refaire le même ne change pas ta note.</>
          : <>Il n&apos;y a plus de {kind} similaire pour rattraper : revois le cours. Refaire le même reste un entraînement.</>}
      </p>
    </div>
  );
}
