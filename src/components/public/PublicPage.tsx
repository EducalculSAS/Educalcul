import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import FadeInSection from "@/components/home/FadeInSection";
import SignupButton from "@/components/public/SignupButton";
import { fetchSignupsOpen } from "@/components/public/fetchSignupsOpen";

/**
 * Briques communes des pages publiques (Calia, Programmes, Méthode, À propos, pages par niveau), reprises À
 * L'IDENTIQUE des pages Offres, Tarifs, FAQ et Contact : en-tête bleu nuit en deux colonnes (texte à gauche, aperçu à
 * droite), sections crème au titre centré, contenu posé à même la page (chaque page a sa propre mise en scène, sans fiches), bandeau final « Prêt à commencer ? ».
 * Aucune de ces pages n'a de bouton « retour » : on navigue par le menu, comme sur Offres.
 */

const SYM = [
  { s: "∑", x: 6, y: 10, z: 96, d: 0, t: 7.2 },
  { s: "π", x: 87, y: 7, z: 72, d: 1.3, t: 8.5 },
  { s: "√", x: 12, y: 62, z: 58, d: 0.6, t: 9.1 },
  { s: "∫", x: 91, y: 48, z: 104, d: 2.1, t: 7.4 },
  { s: "Δ", x: 43, y: 14, z: 50, d: 0.9, t: 10.2 },
  { s: "∞", x: 65, y: 70, z: 66, d: 1.8, t: 8.0 },
  { s: "α", x: 2, y: 40, z: 44, d: 2.7, t: 9.3 },
  { s: "×", x: 76, y: 26, z: 54, d: 0.4, t: 7.8 },
];

export function PublicPage({ children }: { children: ReactNode }) {
  return <div className="flex flex-col min-h-screen" style={{ background: "var(--greek-blue)" }}>{children}</div>;
}

/** Ligne de l'aperçu de droite de l'en-tête (icône dorée + texte), comme sur Offres. */
export function HeroRows({ rows }: { rows: { icon: ReactNode; text: ReactNode }[] }) {
  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
          <span className="shrink-0" style={{ color: "var(--greek-gold)" }}>{row.icon}</span>
          <span className="text-sm" style={{ color: "rgba(240,237,232,0.75)" }}>{row.text}</span>
        </div>
      ))}
    </div>
  );
}

export function PublicHero({ eyebrow, title, highlight, intro, actions, below, aside, centered = false }: {
  /** En-tête centré, l'aperçu passant sous les boutons (pages Méthode et À propos). */
  centered?: boolean;
  eyebrow?: ReactNode;
  /** Première ligne du titre (blanc). */
  title: ReactNode;
  /** Seconde ligne du titre, en doré. */
  highlight?: ReactNode;
  intro?: ReactNode;
  /** Boutons sous l'introduction. */
  actions?: ReactNode;
  /** Liens en petits boutons sous le texte : ils restent côte à côte, même sur téléphone. */
  below?: ReactNode;
  /** Aperçu de droite (masqué sur téléphone, comme sur les autres pages publiques). */
  aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden pt-10 pb-12 md:py-24" style={{ background: "var(--greek-blue)" }}>
      {SYM.map((c, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute font-bold animate-float-symbol select-none pointer-events-none max-md:!opacity-[0.05]"
          style={{ left: `${c.x}%`, top: `${c.y}%`, fontSize: `${c.z}px`, fontFamily: "Georgia,serif", color: "var(--greek-gold)", opacity: 0.1, animationDuration: `${c.t}s`, animationDelay: `${c.d}s` }}
        >
          {c.s}
        </span>
      ))}
      <div className="relative container mx-auto px-6 max-w-5xl">
        <div className={`grid grid-cols-1 ${aside && !centered ? "md:grid-cols-2" : ""} gap-12 items-center`}>
          <div className={centered ? "text-center max-w-2xl mx-auto" : "max-md:text-center"}>
            {eyebrow && <div className="text-sm font-semibold mb-5" style={{ color: "rgba(197,161,72,0.85)" }}>{eyebrow}</div>}
            <h1 className="font-[family-name:var(--font-display)] font-bold leading-tight mb-6 text-white" style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.4rem)" }}>
              {title}
              {highlight && <><br /><span style={{ color: "var(--greek-gold)" }}>{highlight}</span></>}
            </h1>
            {intro && <p className="text-base leading-relaxed mb-8" style={{ color: "rgba(255,255,255,0.55)" }}>{intro}</p>}
            {/* Téléphone : boutons l'un sous l'autre, de la même largeur. */}
            {actions && <div className={`flex gap-3 flex-wrap max-sm:flex-col max-sm:max-w-xs max-sm:mx-auto max-sm:[&_.liquid-glass-wrap]:!w-full max-sm:[&_.liquid-glass-btn]:w-full ${centered ? "justify-center" : "max-md:justify-center"}`}>{actions}</div>}
            {below}
          </div>
          {aside && <div className="hidden md:block">{aside}</div>}
        </div>
      </div>
    </section>
  );
}

/** Section crème au titre centré (petit sur-titre doré, grand titre, sous-titre). */
export function PublicSection({ id, eyebrow, title, highlight, intro, children, tight = false }: {
  id?: string;
  eyebrow?: ReactNode;
  title?: ReactNode;
  highlight?: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
  /** Espacement réduit (section qui en suit une autre de près). */
  tight?: boolean;
}) {
  return (
    <section id={id} className={`${tight ? "py-8 md:py-12" : "py-12 md:py-20"} scroll-mt-20`} style={{ background: "var(--greek-cream)" }}>
      <div className="container mx-auto px-6 max-w-5xl">
        {(eyebrow || title) && (
          <FadeInSection className="text-center mb-8 md:mb-12 max-w-2xl mx-auto">
            {eyebrow && <span className="text-sm font-semibold" style={{ color: "var(--greek-gold-text)" }}>{eyebrow}</span>}
            {title && (
              <h2 className="font-[family-name:var(--font-display)] font-bold leading-tight mt-3 mb-4" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)", color: "var(--greek-blue)" }}>
                {title}{highlight && <> <span style={{ color: "var(--greek-gold-text)" }}>{highlight}</span></>}
              </h2>
            )}
            {intro && <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{intro}</p>}
          </FadeInSection>
        )}
        {children}
      </div>
    </section>
  );
}

/** Bandeau final bleu nuit (identique à celui d'Offres). */
export async function PublicCta({ title, text = "7 jours d'essai gratuit au premier abonnement, sans engagement, résiliable à tout moment.", secondary }: {
  title?: ReactNode;
  text?: ReactNode;
  secondary?: { href: string; label: string };
}) {
  const signupsOpen = await fetchSignupsOpen();
  // Inscriptions coupées : ni « Prêt à commencer ? » ni promesse d'inscription immédiate.
  return (
    <section className="py-14 md:py-24 text-center" style={{ background: "var(--greek-blue)" }}>
      <div className="container mx-auto px-6 max-w-2xl">
        <h2 className="font-[family-name:var(--font-display)] font-bold leading-tight mb-4 text-white" style={{ fontSize: "clamp(1.8rem, 3.5vw, 2.6rem)" }}>{title ?? (signupsOpen ? "Prêt à commencer ?" : "Bientôt disponible")}</h2>
        <p className="text-sm mb-8" style={{ color: "rgba(255,255,255,0.55)" }}>{signupsOpen ? text : "Les inscriptions ne sont pas encore ouvertes. Écrivez-nous pour toute question."}</p>
        <div className="flex gap-3 sm:gap-4 justify-center flex-wrap max-sm:flex-col max-sm:max-w-xs max-sm:mx-auto max-sm:[&_.liquid-glass-wrap]:!w-full max-sm:[&_.liquid-glass-btn]:w-full">
          <SignupButton open={signupsOpen} variant="gold" className="font-[family-name:var(--font-display)] font-bold text-sm">
            <span className="inline-flex items-center gap-2">Commencer gratuitement <ArrowRight className="w-4 h-4" /></span>
          </SignupButton>
          {secondary && (
            <GlassButton href={secondary.href} variant="light" className="font-[family-name:var(--font-display)] font-semibold text-sm">{secondary.label}</GlassButton>
          )}
        </div>
      </div>
    </section>
  );
}
