import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Emblem3D from "@/components/Emblem3D";
import Reveal from "@/components/home/Reveal";
import GlassButton from "@/components/ui/GlassButton";

/** Accueil : les automatismes (calcul mental), haut dans la page. */
export default function AutomatismesSection() {
  return (
    <section className="px-6 py-20" style={{ background: "var(--greek-blue)" }} aria-labelledby="automatismes-titre">
      <Reveal className="max-w-3xl mx-auto flex flex-col items-center text-center">
        <Emblem3D kind="calculator" size={88} />
        <p className="mt-4 text-sm font-bold" style={{ color: "var(--greek-gold)" }}>Gratuit, sans compte</p>
        <h2 id="automatismes-titre" className="mt-2 font-[family-name:var(--font-display)] font-bold text-3xl sm:text-4xl" style={{ color: "#f0ede8" }}>
          Les automatismes, du CP à la Terminale
        </h2>
        <p className="mt-4 text-base leading-relaxed" style={{ color: "rgba(240,237,232,0.7)" }}>
          Le calcul mental de chaque classe, ajouté petit à petit : compléments à 10, tables, relatifs, puissances,
          identités remarquables, dérivées. Chaque réponse est corrigée aussitôt.
        </p>
        <div className="mt-8">
          <GlassButton href="/automatismes/entrainement" variant="gold" className="font-bold">
            S&apos;entraîner maintenant <ArrowRight className="w-4 h-4" />
          </GlassButton>
        </div>
        <Link href="/automatismes" className="mt-5 text-sm font-semibold underline" style={{ color: "rgba(240,237,232,0.85)" }}>
          Voir le programme par classe et les tables
        </Link>
      </Reveal>
    </section>
  );
}
