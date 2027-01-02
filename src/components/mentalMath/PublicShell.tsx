import type { ReactNode } from "react";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import GlassButton from "@/components/ui/GlassButton";
import Breadcrumbs, { type Crumb } from "@/components/seo/Breadcrumbs";
import SeoFaq from "@/components/seo/SeoFaq";
import { PublicHero, PublicPage, PublicSection } from "@/components/public/PublicPage";
import { ORG_REF, SITE_URL } from "@/lib/seo/site";
import { socialMeta } from "@/lib/seo/meta";
import { PAGE_KEYS, PAGE_NAMES, PAGE_PATHS, type PageText } from "@/lib/mentalMath/pageTexts";

export function mentalMathMetadata({ title, intro }: { title: string; intro: string }, path: string): Metadata {
  const full = `${title} | Educalcul`;
  const description = intro.length > 160 ? `${intro.slice(0, intro.lastIndexOf(" ", 157))}…` : intro;
  return { title: { absolute: full }, description, alternates: { canonical: `${SITE_URL}${path}` }, ...socialMeta({ title: full, description, path, type: "article" }) };
}

/** Gabarit commun des pages publiques du calcul mental : en-tête, contenu, questions, liens entre sujets, données structurées. */
export default function PublicShell({ text, path, crumbs = [], learningType, children }: {
  text: PageText;
  path: string;
  /** Après « Accueil › Calcul mental ». */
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
        <PublicHero centered eyebrow="Gratuit, sans compte" title={text.title} intro={text.intro} />
        {children}
        <PublicSection tight>
          {text.faq.length > 0 && (
            <div className="max-w-3xl mx-auto mb-10">
              <h2 className="text-xl font-bold text-[var(--greek-blue)] text-center mb-4">Questions fréquentes</h2>
              <SeoFaq items={text.faq} />
            </div>
          )}
          <nav aria-label="Calcul mental" className="flex flex-wrap justify-center gap-2">
            {PAGE_KEYS.filter((k) => PAGE_PATHS[k] !== path).map((k) => (
              <GlassButton key={k} href={PAGE_PATHS[k]} variant="outline" size="sm">{PAGE_NAMES[k]}</GlassButton>
            ))}
          </nav>
        </PublicSection>
      </main>
      <Footer />
    </PublicPage>
  );
}
