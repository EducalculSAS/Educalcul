import { ArrowRight } from "lucide-react";
import Reveal from "@/components/home/Reveal";
import SectionTitle from "@/components/home/SectionTitle";
import GlassButton from "@/components/ui/GlassButton";
import AutomatismesPreview from "@/components/public/AutomatismesPreview";
import { PAGE_PATHS } from "@/lib/mentalMath/pageTexts";

/** Accueil : les automatismes, gratuits, avec un aperçu à essayer sur place. */
export default function AutomatismesSection() {
  return (
    <section id="automatismes" className="scroll-mt-20 px-6 py-20 md:py-28" style={{ background: "#fff" }} aria-labelledby="automatismes-titre">
      <SectionTitle id="automatismes-titre" eyebrow="Gratuit, sans inscription" title="Les automatismes, à essayer tout de suite">
        Calcul mental, tables, carrés, cubes et nombres premiers : tout est ouvert à tous, sans créer de compte.
      </SectionTitle>
      <Reveal y={36} scale={0.95} className="mx-auto max-w-xl">
        <AutomatismesPreview />
      </Reveal>
      <div className="mt-8 flex justify-center">
        <GlassButton href={PAGE_PATHS.index} variant="navy" className="!px-10 !py-4 !text-base font-bold">
          Voir tous les automatismes <ArrowRight className="w-5 h-5" />
        </GlassButton>
      </div>
    </section>
  );
}
