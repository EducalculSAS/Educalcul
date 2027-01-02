import Reveal from "@/components/home/Reveal";
import Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import FlashQuiz from "@/components/public/FlashQuiz";
import { PAGE_NAMES, PAGE_PATHS } from "@/lib/mentalMath/pageTexts";

const LINKS = ["entrainement", "tables", "carres", "cubes", "premiers"] as const;

/** Accueil : les automatismes (calcul mental), avec une question à jouer sur place. */
export default function AutomatismesSection() {
  return (
    <section className="px-6 pt-24 md:pt-32" style={{ background: "var(--greek-cream)" }} aria-labelledby="automatismes-titre">
      <Reveal className="max-w-3xl mx-auto text-center">
        <div className="flex justify-center"><Emblem3D kind="calculator" size={72} /></div>
        <h2 id="automatismes-titre" className="mt-4 font-[family-name:var(--font-display)] font-bold leading-tight" style={{ color: "var(--greek-blue)", fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)" }}>
          Automatismes : <span style={{ color: "var(--greek-gold-text)" }}>à toi de jouer</span>
        </h2>
      </Reveal>
      <Reveal y={36} scale={0.95} delay={0.1} className="max-w-xl mx-auto mt-8">
        <FlashQuiz />
      </Reveal>
      <nav aria-label="Automatismes" data-glass-alone className="mt-6 flex flex-wrap justify-center gap-3">
        {LINKS.map((k) => (
          <GlassButton key={k} href={PAGE_PATHS[k]} size="sm" variant={k === "entrainement" ? "navy" : "outline"}>
            {PAGE_NAMES[k]}
          </GlassButton>
        ))}
      </nav>
    </section>
  );
}
