import CheckMark from "@/components/ui/CheckMark";
import Emblem3D from "@/components/Emblem3D";
import type { Metadata } from "next";
import { LEVEL_PAGES } from "@/lib/seo/levels";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArrowRight, LogIn, BookOpen, Sparkles, GraduationCap } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import ScrollArrow from "@/components/home/ScrollArrow";
import Reveal, { RevealGroup, RevealItem } from "@/components/home/Reveal";
import FaqAccordionItem from "@/components/tarifs/TarifsFaqItem";
import HomePricingGrid from "@/components/home/HomePricingGrid";
import CaliaHover from "@/components/home/CaliaHover";
import CaliaChatPreview from "@/components/home/CaliaChatPreview";
import GlassButton from "@/components/ui/GlassButton";
import SignupButton from "@/components/public/SignupButton";
import { fetchFeatureOpen, fetchSignupsOpen } from "@/components/public/fetchSignupsOpen";
import ParentDashboardPreview from "@/components/home/ParentDashboardPreview";
import StepsSection from "@/components/home/StepsSection";
import TestimonialsSection from "@/components/home/TestimonialsSection";
import { fetchReviewsForHomepage } from "@/lib/manualReviews";
import { fetchReviewRatingOverride } from "@/lib/reviewRatingOverride";
import { fetchActivePlans } from "@/lib/plans";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { normalizePricingConfig } from "@/lib/pricingConfig";

// Page publique, quasi-statique (avis + tarifs) : ISR plutôt qu'un aller-retour Supabase à chaque visite. Chaque
// régénération coûte ~1,5 s de temps de calcul Vercel : durée longue (6 h), et une modification faite dans l'admin
// rafraîchit la page tout de suite.
export const revalidate = 21600; // 6 h ; rafraîchie à la demande par revalidatePublicPages() (src/lib/revalidatePublic.ts)

export const metadata: Metadata = {
  title: { absolute: "Cours de maths du CP à la Terminale avec IA | Educalcul" },
  alternates: { canonical: "https://educalcul.com" },
};


/* ─── Symboles math hero — animation CSS pure, aucun état React requis ─── */
const SYM = [
  { s: "∑", x: 6, y: 10, z: 96, d: 0, t: 7.2 },
  { s: "π", x: 87, y: 7, z: 72, d: 1.3, t: 8.5 },
  { s: "√", x: 12, y: 62, z: 58, d: 0.6, t: 9.1 },
  { s: "∫", x: 91, y: 48, z: 104, d: 2.1, t: 7.4 },
  { s: "Δ", x: 43, y: 14, z: 50, d: 0.9, t: 10.2 },
  { s: "∞", x: 65, y: 70, z: 66, d: 1.8, t: 8.0 },
  { s: "α", x: 2, y: 40, z: 44, d: 2.7, t: 9.3 },
  { s: "×", x: 76, y: 26, z: 54, d: 0.4, t: 7.8 },
  { s: "θ", x: 50, y: 78, z: 62, d: 2.0, t: 8.8 },
  { s: "β", x: 28, y: 53, z: 42, d: 3.3, t: 10.5 },
  { s: "≠", x: 58, y: 30, z: 46, d: 1.1, t: 9.7 },
  { s: "÷", x: 19, y: 84, z: 38, d: 2.9, t: 7.3 },
  { s: "φ", x: 74, y: 82, z: 52, d: 1.6, t: 8.4 },
  { s: "μ", x: 35, y: 22, z: 44, d: 0.7, t: 9.0 },
  { s: "²", x: 82, y: 55, z: 60, d: 2.4, t: 7.6 },
  { s: "³", x: 47, y: 90, z: 38, d: 1.2, t: 10.0 },
  { s: "λ", x: 16, y: 33, z: 48, d: 3.0, t: 8.2 },
  { s: "ω", x: 93, y: 75, z: 56, d: 0.3, t: 9.5 },
];

const MINI_FAQ = [
  { q: "Combien coûte l'essai ?", a: "Rien pendant 7 jours : l'accès est complet et aucun prélèvement n'a lieu si vous résiliez avant la fin de l'essai. L'essai est réservé au premier abonnement. La formule Découverte, elle, reste gratuite." },
  { q: "Puis-je résilier à tout moment ?", a: "Oui, sans engagement ni justification, directement depuis l'espace parent." },
  { q: "Le contenu suit-il le programme officiel ?", a: "Oui : chaque cours et exercice est rattaché à un niveau et à une notion des programmes de l'Éducation nationale, du CP à la Terminale (voie générale)." },
];

export default async function Home() {
  const [tpReviews, ratingOverride, allPlans, { data: pricingRow }, signupsOpen, mentalOpen] = await Promise.all([
    fetchReviewsForHomepage(),
    fetchReviewRatingOverride(),
    fetchActivePlans(),
    supabaseAdmin.from("app_settings").select("value").eq("key", "pricing_config").maybeSingle(),
    fetchSignupsOpen(),
    fetchFeatureOpen("mental_math"),
  ]);
  // Mêmes réglages que la page Tarifs (admin > Abonnements) : périodes, présentation par formule, fiche « Populaire ».
  const pricingCfg = normalizePricingConfig(pricingRow?.value);

  const plans = allPlans;

  return (
    <div className="flex flex-col min-h-screen" style={{ background: "var(--greek-blue)" }}>
      <Navbar />
      <ScrollArrow />
      <main className="flex flex-col flex-1">

      {/* ════════════════════════════════════════════════════════
          HERO
      ════════════════════════════════════════════════════════ */}
      <section
        className="relative flex flex-col items-center justify-center overflow-hidden"
        style={{ minHeight: "100dvh", background: "var(--greek-blue)", paddingTop: "var(--nav-h)" }}
      >
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          {SYM.map((cfg, i) => (
            <span
              key={i}
              className="absolute font-bold animate-float-symbol"
              style={{
                left: `${cfg.x}%`,
                top: `${cfg.y}%`,
                fontSize: `${cfg.z}px`,
                fontFamily: "Georgia, serif",
                color: "var(--greek-gold)",
                opacity: 0.13,
                animationDuration: `${cfg.t}s`,
                animationDelay: `${cfg.d}s`,
              }}
            >
              {cfg.s}
            </span>
          ))}
        </div>

        <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-3xl">
          <div className="hero-rise hero-rise-1 mb-6">
            <Image src="/logo.png" alt="Educalcul" width={190} height={108} className="w-auto object-contain" style={{ height: 100 }} priority unoptimized />
          </div>

          <h1
            className="font-[family-name:var(--font-display)] font-bold leading-[0.98] tracking-tight mb-8 hero-rise hero-rise-2 max-w-3xl"
            style={{ color: "#f0ede8", fontSize: "clamp(2.4rem, 5vw, 4rem)" }}
          >
            Les maths du CP à la Terminale,<br />
            <span className="text-gradient-gold">comprises pas&nbsp;à&nbsp;pas</span>
          </h1>

          <p className="text-base leading-relaxed mb-12 max-w-lg hero-rise hero-rise-3" style={{ color: "rgba(240,237,232,0.55)" }}>
            Des cours courts, des exercices corrigés et Calia, un tuteur IA qui guide l&apos;élève sans lui donner la réponse.
            Les parents suivent la progression de chaque enfant.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 hero-rise hero-rise-4 max-sm:w-full max-sm:max-w-xs max-sm:[&_.liquid-glass-wrap]:!w-full max-sm:[&_.liquid-glass-btn]:w-full">
            <SignupButton open={signupsOpen} variant="gold" className="font-bold">
              Commencer gratuitement <ArrowRight className="w-4 h-4" />
            </SignupButton>
            <GlassButton href="/auth/connexion" variant="light" className="font-semibold">
              <LogIn className="w-4 h-4" /> Se connecter
            </GlassButton>
          </div>

          <p className="text-sm italic mt-10 hero-rise hero-rise-5" style={{ color: "rgba(197,161,72,0.85)", fontFamily: "Georgia, serif" }}>
            Educalcul, par amour des mathématiques.
          </p>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          BANDEAU DE PREUVE, faits vérifiables, pas de chiffres inventés
      ════════════════════════════════════════════════════════ */}
      <section className="py-6 px-6" style={{ background: "var(--greek-cream)", borderBottom: "1px solid var(--greek-border)" }}>
        <Reveal y={12} className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--greek-blue)" }}>
            <GraduationCap className="w-4 h-4" style={{ color: "var(--greek-gold)" }} /> Du CP à la Terminale
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--greek-blue)" }}>
            <Sparkles className="w-4 h-4" style={{ color: "var(--greek-gold)" }} /> Tuteur IA qui guide sans répondre
          </div>
          <div className="w-px h-5 hidden sm:block" style={{ background: "var(--greek-border)" }} />
          <div className="flex items-center gap-3 text-sm font-semibold max-sm:justify-center max-sm:text-center" style={{ color: "var(--greek-blue)" }}>
            <span className="shrink-0"><Emblem3D kind="book" size={40} float={false} /></span>
            Cours construits à partir des programmes officiels
          </div>
        </Reveal>
      </section>

      {/* ════════════════════════════════════════════════════════
          GRAND ÉNONCÉ
      ════════════════════════════════════════════════════════ */}
      <section className="pt-44 pb-36 px-6" style={{ background: "var(--greek-cream)" }}>
        <Reveal className="max-w-4xl mx-auto text-center" y={44} scale={0.94} duration={1}>
          <blockquote
            className="font-[family-name:var(--font-display)] font-bold leading-[1.15]"
            style={{ fontSize: "clamp(2rem, 4.2vw, 3.4rem)" }}
          >
            <span style={{ color: "var(--greek-blue)" }}>Comprendre, s&apos;entraîner,</span>
            <br />
            <span className="text-gradient-gold-dark">savoir où l&apos;on en est.</span>
          </blockquote>
          <p className="mt-8 text-base leading-relaxed max-w-xl mx-auto" style={{ color: "var(--text-muted)" }}>
            Educalcul tient en trois choses : un cours clair par notion, des exercices corrigés tout de suite, et un suivi que les parents peuvent lire.
          </p>
        </Reveal>
      </section>

      {/* ════════════════════════════════════════════════════════
          VITRINE DES FONCTIONNALITÉS, rangées alternées
      ════════════════════════════════════════════════════════ */}
      <section className="pb-8 px-6" style={{ background: "var(--greek-cream)" }}>
        <div className="max-w-5xl mx-auto flex flex-col gap-28 md:gap-36">
          {/* Rangée A — Cours */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
            <Reveal y={36} scale={0.96}>
              <div className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: "var(--greek-gold-text)" }}>
                1 · Cours et exercices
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
                {mentalOpen && (
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                    À essayer sans compte : le <Link href="/calcul-mental" className="font-semibold underline" style={{ color: "var(--greek-gold-text)" }}>calcul mental</Link>, tables et exercices corrigés.
                  </p>
                )}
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
                2 · IA pédagogique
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
                3 · Suivi parents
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

      {/* ════════════════════════════════════════════════════════
          APERÇU TARIFS
      ════════════════════════════════════════════════════════ */}
      {plans.length > 0 && (
        <section className="pt-28 pb-16 px-6" style={{ background: "var(--greek-cream)" }}>
          <div className="max-w-5xl mx-auto">
            <Reveal className="text-center mb-14" y={20}>
              <p className="text-sm font-semibold mb-2" style={{ color: "var(--greek-gold-text)" }}>Tarifs</p>
              <h2 className="font-[family-name:var(--font-display)] font-bold" style={{ color: "var(--greek-blue)", fontSize: "clamp(1.6rem, 2.8vw, 2.4rem)", letterSpacing: "-0.01em" }}>
                Une formule pour chaque famille
              </h2>
            </Reveal>
            <HomePricingGrid plans={plans} periods={pricingCfg.periods} layout={pricingCfg.layout} popularAuto={pricingCfg.popularAuto} />
            <Reveal y={12} delay={0.2} className="text-center mt-10">
              <Link href="/tarifs" className="text-sm font-bold underline underline-offset-4" style={{ color: "var(--greek-blue)" }}>
                Comparer toutes les formules
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════════════════
          TRUSTPILOT, badge compact uniquement
      ════════════════════════════════════════════════════════ */}
      <section className="pb-24 px-6" style={{ background: "var(--greek-cream)" }}>
        <Reveal y={16} className="max-w-5xl mx-auto flex justify-center">
          <TestimonialsSection reviews={tpReviews} ratingOverride={ratingOverride} compact />
        </Reveal>
      </section>

      {/* ════════════════════════════════════════════════════════
          COMMENT ÇA MARCHE
      ════════════════════════════════════════════════════════ */}
      <StepsSection />

      {/* ════════════════════════════════════════════════════════
          QUESTIONS FRÉQUENTES
      ════════════════════════════════════════════════════════ */}
      <section className="pt-24 pb-36 px-6" style={{ background: "var(--greek-cream)" }}>
        <div className="max-w-3xl mx-auto">
          <Reveal className="text-center mb-10" y={20}>
            <p className="text-sm font-semibold mb-2" style={{ color: "var(--greek-gold-text)" }}>Questions fréquentes</p>
            <h2 className="font-[family-name:var(--font-display)] font-bold" style={{ color: "var(--greek-blue)", fontSize: "clamp(1.6rem, 2.8vw, 2.4rem)", letterSpacing: "-0.01em" }}>
              Questions fréquentes
            </h2>
          </Reveal>
          <RevealGroup className="flex flex-col gap-3" stagger={0.08}>
            {MINI_FAQ.map((f) => (
              <RevealItem key={f.q}>
                <FaqAccordionItem question={f.q} answer={f.a} />
              </RevealItem>
            ))}
          </RevealGroup>
          <Reveal y={12} delay={0.15} className="text-center mt-8">
            <GlassButton href="/faq" variant="outline" size="sm">
              Voir toutes les questions
            </GlassButton>
          </Reveal>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          CTA FINAL
      ════════════════════════════════════════════════════════ */}
      <section className="relative py-36 px-6 overflow-hidden" style={{ background: "var(--greek-blue)" }}>
        <Reveal className="relative z-10 text-center max-w-2xl mx-auto" y={36} scale={0.95}>
          <h2
            className={`font-[family-name:var(--font-display)] font-bold leading-[1.1] ${signupsOpen ? "mb-6" : "mb-10"}`}
            style={{ color: "#f0ede8", fontSize: "clamp(2.1rem, 4.2vw, 3.2rem)" }}
          >
            {signupsOpen ? "Essayez Educalcul" : "Educalcul, bientôt"}<br />
            <span className="text-gradient-gold">avec votre enfant.</span>
          </h2>
          {signupsOpen && (
            <div className="flex flex-wrap justify-center gap-4 mb-10 text-sm" style={{ color: "rgba(240,237,232,0.42)" }}>
              <span className="flex items-center gap-1.5"><CheckMark className="w-4 h-4" aria-hidden="true" /> 7 jours d&apos;essai gratuit</span>
              <span className="flex items-center gap-1.5"><CheckMark className="w-4 h-4" aria-hidden="true" /> Sans engagement</span>
              <span className="flex items-center gap-1.5"><CheckMark className="w-4 h-4" aria-hidden="true" /> Annulable à tout moment</span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <SignupButton open={signupsOpen} variant="gold" className="font-bold">
              Commencer gratuitement <ArrowRight className="w-4 h-4" />
            </SignupButton>
            <GlassButton href="/offres" variant="light" className="font-semibold">
              Voir les offres
            </GlassButton>
          </div>
        </Reveal>
      </section>

      </main>

      <Footer />
    </div>
  );
}
