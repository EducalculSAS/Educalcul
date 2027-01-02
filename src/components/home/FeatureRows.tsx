import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import Reveal from "@/components/home/Reveal";
import SectionTitle from "@/components/home/SectionTitle";
import CaliaHover from "@/components/home/CaliaHover";
import CaliaChatPreview from "@/components/home/CaliaChatPreview";
import ParentDashboardPreview from "@/components/home/ParentDashboardPreview";
import GlassButton from "@/components/ui/GlassButton";
import { LEVEL_PAGES } from "@/lib/seo/levels";

/** Accueil : cours et exercices, Calia, suivi des parents. */
export default function FeatureRows() {
  return (
      <section className="py-20 md:py-28 px-6" style={{ background: "var(--greek-cream)" }}>
        <SectionTitle eyebrow="Avec un compte" title="Comprendre, s'entraîner, savoir où l'on en est">
          Un cours clair par notion, des exercices corrigés tout de suite, et un suivi que les parents peuvent lire.
        </SectionTitle>
        <div className="max-w-5xl mx-auto flex flex-col gap-20 md:gap-24">
          {/* Rangée A — Cours */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
            <Reveal y={36} scale={0.96}>
              <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: "var(--greek-gold-text)" }}>
                Cours et exercices
              </div>
              <h2 className="font-[family-name:var(--font-display)] font-bold leading-tight mb-4" style={{ color: "var(--greek-blue)", fontSize: "clamp(1.6rem, 2.6vw, 2.2rem)", letterSpacing: "-0.01em" }}>
                Le programme officiel,<br />chapitre par chapitre
              </h2>
              <p className="text-base leading-relaxed max-w-md" style={{ color: "var(--text-muted)" }}>
                Cours structurés, exercices progressifs, corrections détaillées, construits chapitre par chapitre sur le programme officiel, du CP à la Terminale.
              </p>
            </Reveal>
            <Reveal y={36} scale={0.95} delay={0.1} className="rounded-3xl p-5 sm:p-8 md:min-h-[280px] transition-transform duration-500 hover:-translate-y-1" style={{ background: "#fff", border: "1px solid var(--greek-border)" }}>
              <div className="h-full flex flex-col justify-center gap-4">
                <p className="font-[family-name:var(--font-display)] font-bold text-lg" style={{ color: "var(--greek-blue)" }}>Le programme de chaque niveau</p>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  Les notions au programme, les compétences travaillées et un exercice à essayer, classe par classe, d&apos;après les textes officiels.
                </p>
                <nav aria-label="Programmes par niveau" className="flex flex-wrap gap-2">
                  {LEVEL_PAGES.map((l) => (
                    <Link key={l.slug} href={`/programmes/${l.slug}`} className="px-3 py-1.5 rounded-full text-xs font-bold transition-colors hover:bg-[rgba(197,161,72,0.18)]" style={{ background: "rgba(197,161,72,0.08)", border: "1px solid rgba(197,161,72,0.25)", color: "var(--greek-blue)" }}>
                      {l.short}
                    </Link>
                  ))}
                </nav>
                <div>
                  <GlassButton href="/programmes" variant="navy" size="sm">
                    <BookOpen className="w-4 h-4" /> Voir tous les programmes
                  </GlassButton>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Rangée B — Calia */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
            <Reveal y={36} scale={0.95} delay={0.1} className="order-2 md:order-1 rounded-3xl p-5 sm:p-8 md:min-h-[280px] relative overflow-visible transition-transform duration-500 hover:-translate-y-1" style={{ background: "var(--greek-blue)" }}>
              <div className="relative z-10 h-full flex flex-col justify-center gap-4">
                <CaliaHover />

                <CaliaChatPreview />

                <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold w-fit" style={{ color: "var(--greek-gold)" }}>
                  <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: "var(--greek-gold)" }} />
                  Disponible le soir et le week-end
                </div>
              </div>
            </Reveal>
            <Reveal y={36} scale={0.95} className="order-1 md:order-2">
              <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: "var(--greek-gold-text)" }}>
                IA pédagogique
              </div>
              <h2 className="font-[family-name:var(--font-display)] font-bold leading-tight mb-4" style={{ color: "var(--greek-blue)", fontSize: "clamp(1.6rem, 2.6vw, 2.2rem)", letterSpacing: "-0.01em" }}>
                Un tuteur IA qui pose<br />les bonnes questions
              </h2>
              <p className="text-base leading-relaxed max-w-md" style={{ color: "var(--text-muted)" }}>
                Jamais la réponse tout de suite : Calia repère où ça bloque et guide l&apos;élève jusqu&apos;au déclic, avec la méthode socratique.
              </p>
              <div className="mt-6">
                <GlassButton href="/calia-tuteur-ia-maths" variant="outline" size="sm">
                  Tout savoir sur Calia <ArrowRight className="w-4 h-4" />
                </GlassButton>
              </div>
            </Reveal>
          </div>

          {/* Rangée C — Suivi Parents */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
            <Reveal y={36} scale={0.96}>
              <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: "var(--greek-gold-text)" }}>
                Suivi parents
              </div>
              <h2 className="font-[family-name:var(--font-display)] font-bold leading-tight mb-4" style={{ color: "var(--greek-blue)", fontSize: "clamp(1.6rem, 2.6vw, 2.2rem)", letterSpacing: "-0.01em" }}>
                Vous voyez<br />où en est votre enfant
              </h2>
              <p className="text-base leading-relaxed max-w-md" style={{ color: "var(--text-muted)" }}>
                Progression par chapitre, objectifs et séries, alerte quand il décroche : un tableau de bord par enfant, et un bulletin à imprimer.
              </p>
            </Reveal>
            <Reveal y={36} scale={0.95} delay={0.1}>
              <ParentDashboardPreview />
            </Reveal>
          </div>
        </div>
      </section>
  );
}
