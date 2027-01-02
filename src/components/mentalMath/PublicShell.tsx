import type { ReactNode } from "react";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import GlassButton from "@/components/ui/GlassButton";
import { TexText } from "./Tex";
import Breadcrumbs, { type Crumb } from "@/components/seo/Breadcrumbs";
import SeoFaq from "@/components/seo/SeoFaq";
import { PublicHero, PublicPage, PublicSection } from "@/components/public/PublicPage";
import { ORG_REF, SITE_URL } from "@/lib/seo/site";
import { socialMeta } from "@/lib/seo/meta";
import { PAGE_KEYS, PAGE_NAMES, PAGE_PATHS, type PageText } from "@/lib/mentalMath/pageTexts";

export const TEXT_LINK = "text-sm font-semibold underline text-[var(--greek-blue)]";

export function mentalMathMetadata({ title, intro }: { title: string; intro: string }, path: string): Metadata {
  const full = `${title} | Educalcul`;
  const description = intro.length > 160 ? `${intro.slice(0, intro.lastIndexOf(" ", 157))}…` : intro;
  return { title: { absolute: full }, description, alternates: { canonical: `${SITE_URL}${path}` }, ...socialMeta({ title: full, description, path, type: "article" }) };
}

/** Gabarit commun des pages publiques du calcul mental : en-tête, contenu, questions, liens entre sujets, données structurées. */
export default function PublicShell({ text, path, crumbs = [], learningType, children }: {
  text: PageText;
  path: string;
  /** Après « Accueil › Automatismes ». */
  crumbs?: Crumb[];
  /** Nature de la ressource pour les moteurs (« Fiche de référence », « Exercices »…). */
  learningType: string;
  children: ReactNode;
}) {
  const resource = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: text.title,
    description: text.intro,
    url: `${SITE_URL}${path}`,
    inLanguage: "fr-FR",
    learningResourceType: learningType,
    teaches: "Calcul mental",
    isAccessibleForFree: true,
    provider: ORG_REF,
  };
  return (
    <PublicPage>
      <JsonLd data={resource} />
      <Breadcrumbs hidden items={[{ name: "Accueil", href: "/" }, { name: PAGE_NAMES.index, href: PAGE_PATHS.index }, ...crumbs]} />
      <Navbar />
      <main className="flex-grow pt-[64px]">
        <PublicHero
          centered
          title={text.title}
          intro={<TexText>{text.intro}</TexText>}
          eyebrow={
            <nav aria-label="Automatismes" data-glass-alone className="flex flex-wrap justify-center gap-2">
              {PAGE_KEYS.map((k) => (
                <GlassButton key={k} href={PAGE_PATHS[k]} size="sm" variant={PAGE_PATHS[k] === path ? "gold" : "light"} aria-current={PAGE_PATHS[k] === path ? "page" : undefined}>
                  {PAGE_NAMES[k]}
                </GlassButton>
              ))}
            </nav>
          }
        />
        {children}
        <PublicSection tight>
          {text.faq.length > 0 && (
            <div className="max-w-3xl mx-auto">
              <h2 className="text-xl font-bold text-[var(--greek-blue)] text-center mb-4">Questions fréquentes</h2>
              <SeoFaq items={text.faq} />
            </div>
          )}
        </PublicSection>
      </main>
      <Footer />
    </PublicPage>
  );
}
