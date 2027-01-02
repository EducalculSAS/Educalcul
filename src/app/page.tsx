import CheckMark from "@/components/ui/CheckMark";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArrowRight, LogIn } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import ScrollArrow from "@/components/home/ScrollArrow";
import Reveal, { RevealGroup, RevealItem } from "@/components/home/Reveal";
import FaqAccordionItem from "@/components/tarifs/TarifsFaqItem";
import HomePricingGrid from "@/components/home/HomePricingGrid";
import GlassButton from "@/components/ui/GlassButton";
import AutomatismesSection from "@/components/public/AutomatismesSection";
import SignupButton from "@/components/public/SignupButton";
import { fetchFeatureOpen, fetchSignupsOpen } from "@/components/public/fetchSignupsOpen";
import FeatureRows from "@/components/home/FeatureRows";
import SectionTitle from "@/components/home/SectionTitle";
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
      {!mentalOpen && <ScrollArrow />}
      {/* Fond beige partout : « bg-white » des cartes reprend la couleur de la page. */}
      <main className="home-cream flex flex-col flex-1">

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

          {mentalOpen && (
            <a href="#automatismes" className="hero-rise hero-rise-4 mt-6 text-sm font-semibold underline underline-offset-4" style={{ color: "#f0ede8" }}>
              Automatismes gratuits, sans inscription ↓
            </a>
          )}

          <p className="text-sm italic mt-6 hero-rise hero-rise-5" style={{ color: "rgba(197,161,72,0.85)", fontFamily: "Georgia, serif" }}>
            Educalcul, par amour des mathématiques.
          </p>
        </div>
      </section>

      {mentalOpen && <AutomatismesSection />}

      <FeatureRows />

      <StepsSection />

      {/* ════════════════════════════════════════════════════════
          APERÇU TARIFS
      ════════════════════════════════════════════════════════ */}
      {plans.length > 0 && (
        <section className="py-20 md:py-28 px-6" style={{ background: "var(--greek-cream)" }}>
          <div className="max-w-5xl mx-auto">
            <SectionTitle eyebrow="Tarifs" title="Une formule pour chaque famille" />
            <HomePricingGrid plans={plans} periods={pricingCfg.periods} layout={pricingCfg.layout} popularAuto={pricingCfg.popularAuto} />
            <Reveal y={12} delay={0.2} className="text-center mt-10">
              <Link href="/tarifs" className="text-sm font-bold underline underline-offset-4" style={{ color: "var(--greek-blue)" }}>
                Comparer toutes les formules
              </Link>
            </Reveal>
            <Reveal y={16} className="mt-12 flex justify-center">
              <TestimonialsSection reviews={tpReviews} ratingOverride={ratingOverride} compact />
            </Reveal>
          </div>
        </section>
      )}

      {/* ════════════════════════════════════════════════════════
          QUESTIONS FRÉQUENTES
      ════════════════════════════════════════════════════════ */}
      <section className="py-20 md:py-28 px-6" style={{ background: "var(--greek-cream)" }}>
        <div className="max-w-3xl mx-auto">
          <SectionTitle eyebrow="FAQ" title="Questions fréquentes" />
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
      <section className="relative py-24 md:py-32 px-6 overflow-hidden" style={{ background: "var(--greek-blue)" }}>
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
