import Emblem3D from "@/components/Emblem3D";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GlassButton from "@/components/ui/GlassButton";
import SignupButton from "@/components/public/SignupButton";
import { fetchSignupsOpen } from "@/components/public/fetchSignupsOpen";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import JsonLd from "@/components/JsonLd";
import FadeInSection from "@/components/home/FadeInSection";
import { PublicCta, PublicHero, PublicPage, PublicSection } from "@/components/public/PublicPage";
import { ORG_REF, SEO_UPDATED } from "@/lib/seo/site";
import { socialMeta } from "@/lib/seo/meta";

const BASE = "https://educalcul.com";
const TITLE = "Méthode pédagogique Educalcul : comprendre plutôt que recopier";
const DESCRIPTION = "Comment Educalcul fait progresser en maths : cours courts, entraînement progressif, correction expliquée, révisions espacées et une IA, Calia, qui guide par questions sans donner la réponse.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${BASE}/methode-pedagogique` },
  ...socialMeta({ title: TITLE, description: DESCRIPTION, path: "/methode-pedagogique" }),
};

const STEPS = [
  { icon: "book" as const, title: "Comprendre", subtitle: "Étape 1", text: "Un cours court et clair par notion : une définition, des exemples, les pièges à éviter. Pas de pavé à lire, l'essentiel." },
  { icon: "target" as const, title: "S'entraîner", subtitle: "Étape 2", text: "Des exercices du plus simple au plus exigeant. Chaque réponse est corrigée tout de suite, avec l'explication de l'erreur." },
  { icon: "clock" as const, title: "Retenir", subtitle: "Étape 3", text: "Des quiz courts et des révisions : une notion ratée revient plus tard, jusqu'à ce qu'elle soit acquise." },
  { icon: "compass" as const, title: "Se situer", subtitle: "Étape 4", text: "Une checklist « je sais faire » à la fin des cours, des objectifs du jour et une progression visible." },
];

const PRINCIPLES = [
  { title: "Le programme officiel, rien que le programme", text: "Chaque contenu est rattaché à un niveau et à une notion des programmes de l'Éducation nationale. L'élève travaille ce qu'on attend de lui en classe." },
  { title: "L'erreur fait partie de l'apprentissage", text: "Une erreur n'est pas une sanction : c'est une information. La correction explique pourquoi la réponse ne marche pas et comment s'y prendre." },
  { title: "La régularité plutôt que la quantité", text: "Dix à vingt minutes par jour valent mieux qu'une longue séance la veille du contrôle. Les séries et les objectifs du jour encouragent ce rythme." },
  { title: "La motivation compte", text: "Badges, contours, titres et mini-jeux : la progression se voit et se fête, sans détourner des maths." },
];

function Frac({ n, d }: { n: number; d: number }) {
  return (
    <span role="math" aria-label={`${n} sur ${d}`} className="inline-flex flex-col items-center align-middle text-sm leading-tight mx-0.5">
      <span aria-hidden="true" className="px-1 border-b border-current">{n}</span>
      <span aria-hidden="true">{d}</span>
    </span>
  );
}

const EXAMPLE: { who: "L'élève" | "Calia"; line: React.ReactNode }[] = [
  { who: "L'élève", line: <span className="text-red-500"><Frac n={1} d={2} /> + <Frac n={1} d={4} /> = <Frac n={2} d={6} /></span> },
  { who: "Calia", line: <>« <Frac n={2} d={6} />, c&apos;est plus ou moins qu&apos;une moitié ? »</> },
  { who: "L'élève", line: "« Moins… alors que j'ai ajouté quelque chose. Ça ne va pas. »" },
  { who: "Calia", line: "« Bien vu. Une moitié, ça fait combien de quarts ? »" },
  { who: "L'élève", line: <><Frac n={1} d={2} /> + <Frac n={1} d={4} /> = <Frac n={2} d={4} /> + <Frac n={1} d={4} /> = <Frac n={3} d={4} /></> },
];

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: TITLE,
  description: DESCRIPTION,
  url: `${BASE}/methode-pedagogique`,
  mainEntityOfPage: `${BASE}/methode-pedagogique`,
  inLanguage: "fr-FR",
  datePublished: "2026-11-04",
  dateModified: SEO_UPDATED,
  author: ORG_REF,
  publisher: ORG_REF,
};

// ISR : régénérée au plus toutes les 6 h, et tout de suite quand l'admin ouvre ou coupe les inscriptions.
export const revalidate = 21600;

export default async function MethodePage() {
  const signupsOpen = await fetchSignupsOpen();
  return (
    <PublicPage>
      <Navbar />
      <main className="flex-grow pt-[64px]">
        <JsonLd data={articleSchema} />
        <Breadcrumbs hidden items={[{ name: "Accueil", href: "/" }, { name: "Méthode pédagogique", href: "/methode-pedagogique" }]} />
        <PublicHero
          eyebrow="Méthode pédagogique"
          title="Comprendre"
          highlight="plutôt que recopier"
          intro="Un élève progresse quand il trouve lui-même, avec la bonne aide au bon moment. Tout Educalcul est construit autour de cette idée."
          actions={
            <>
              <SignupButton open={signupsOpen} variant="gold" className="font-[family-name:var(--font-display)] font-bold text-sm">
                <span className="inline-flex items-center gap-2">Commencer gratuitement <ArrowRight className="w-4 h-4" /></span>
              </SignupButton>
              <GlassButton href="/programmes" variant="light" className="font-[family-name:var(--font-display)] font-semibold text-sm">Voir les programmes</GlassButton>
            </>
          }
          centered
          aside={
            <ol className="flex items-start justify-center max-w-2xl mx-auto">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative flex-1 flex flex-col items-center gap-2 text-center">
                  {i > 0 && <span aria-hidden="true" className="absolute top-8 right-1/2 w-full border-t border-dashed border-[var(--greek-gold)]/50" />}
                  <span className="relative flex items-center justify-center w-16 h-16 rounded-full bg-[var(--greek-blue)] ring-1 ring-[var(--greek-gold)]"><Emblem3D kind={s.icon} size={38} float={false} onDark /></span>
                  <span className="font-[family-name:var(--font-display)] text-sm font-bold text-white/85">{s.title}</span>
                </li>
              ))}
            </ol>
          }
        />

        <PublicSection eyebrow="Sur le cahier" title="Une erreur," highlight="et après ?">
          {/* Un exemple, à la manière d'une page de cahier : marge rouge et lignes, sans encadré. */}
          <ol className="max-w-xl mx-auto border-l-2 border-red-400/60">
            {EXAMPLE.map((l, i) => (
              <li key={i} className="border-b border-[var(--greek-border)] pl-4 sm:pl-6 py-4">
                <p className="text-xs font-semibold mb-1" style={{ color: l.who === "Calia" ? "var(--greek-gold-text)" : "var(--text-muted)" }}>{l.who}</p>
                <div className="text-base leading-relaxed" style={{ color: "var(--greek-blue)" }}>{l.line}</div>
              </li>
            ))}
          </ol>
          <p className="max-w-xl mx-auto mt-5 text-sm text-center" style={{ color: "var(--text-muted)" }}>
            Calia n&apos;a pas donné le résultat : l&apos;élève l&apos;a trouvé.
          </p>
        </PublicSection>

        <PublicSection eyebrow="Le parcours" title="Quatre temps" highlight="pour chaque notion." intro="Du CP à la Terminale, la même méthode, adaptée au niveau de chaque élève.">
          <ol className="relative max-w-3xl mx-auto">
            <span aria-hidden="true" className="absolute left-7 md:left-1/2 top-2 bottom-2 w-px bg-gradient-to-b from-transparent via-[var(--greek-gold)] to-transparent" />
            {STEPS.map((s, i) => (
              <li key={s.title} className={`relative flex pl-20 md:pl-0 py-7 ${i % 2 ? "md:justify-end" : "md:justify-start"}`}>
                <span className="absolute left-0 md:left-1/2 md:-translate-x-1/2 top-7 flex items-center justify-center w-14 h-14 rounded-full bg-[var(--greek-cream)] ring-1 ring-[var(--greek-gold)]">
                  <Emblem3D kind={s.icon} size={34} float={false} />
                </span>
                <FadeInSection delayMs={i * 80} className={`md:w-[calc(50%-3.5rem)] ${i % 2 ? "" : "md:text-right"}`}>
                  <p className="font-[family-name:var(--font-display)] font-bold text-5xl leading-none mb-2" style={{ color: "var(--greek-gold-text)", opacity: 0.35 }}>{i + 1}</p>
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-2xl mb-2" style={{ color: "var(--greek-blue)" }}>{s.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{s.text}</p>
                </FadeInSection>
              </li>
            ))}
          </ol>
        </PublicSection>

        <PublicSection eyebrow="L'IA au service de la méthode" title="Une aide disponible," highlight="jamais une réponse toute faite.">
          <FadeInSection className="max-w-2xl mx-auto text-center space-y-4 text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>
            <p>
              L&apos;intelligence artificielle change la façon d&apos;apprendre : nous l&apos;utilisons pour ce qu&apos;elle fait de mieux,
              être disponible et patiente, à tout moment, pour chaque élève.
            </p>
            <p>
              Mais une IA qui donne les réponses n&apos;apprend rien à personne. Calia, notre tuteur IA, suit la méthode socratique :
              elle pose la question qui débloque, propose un indice adapté à l&apos;erreur, réexplique autrement si besoin, et laisse
              l&apos;élève trouver. Elle ne fait jamais un devoir à sa place.
            </p>
            <div className="flex justify-center pt-4">
              <GlassButton href="/calia-tuteur-ia-maths" variant="navy">Découvrir Calia <ArrowRight className="w-4 h-4" /></GlassButton>
            </div>
          </FadeInSection>
        </PublicSection>

        <PublicSection eyebrow="Nos principes" title="Ce qui guide" highlight="chaque contenu.">
          <ul className="max-w-3xl mx-auto border-t border-[var(--greek-border)]">
            {PRINCIPLES.map((p, i) => (
              <li key={p.title} className="border-b border-[var(--greek-border)]">
                <FadeInSection delayMs={i * 80} className="grid grid-cols-[3rem_1fr] sm:grid-cols-[5rem_1fr] gap-4 py-8">
                  <span aria-hidden="true" className="font-[family-name:var(--font-display)] font-bold text-3xl sm:text-4xl" style={{ color: "var(--greek-gold-text)" }}>{["I", "II", "III", "IV"][i]}</span>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] font-bold text-xl mb-2" style={{ color: "var(--greek-blue)" }}>{p.title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{p.text}</p>
                  </div>
                </FadeInSection>
              </li>
            ))}
          </ul>

          {/* Les parents : même bandeau que « Plusieurs enfants, un seul abonnement » sur Offres. */}
          <FadeInSection className="mt-12 max-w-3xl mx-auto flex flex-col sm:flex-row items-center gap-5 px-6 py-8 rounded-[40px]" style={{ background: "var(--greek-blue)", border: "1px solid rgba(197,161,72,0.12)" }}>
            <Emblem3D kind="family" size={56} float={false} onDark className="flex-shrink-0" />
            <div className="flex-1 text-center sm:text-left">
              <p className="font-[family-name:var(--font-display)] font-bold text-white text-sm">Les parents, partenaires de la méthode</p>
              <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.6)" }}>
                Le parent voit l&apos;activité, les scores et les notions à retravailler, règle des objectifs et des heures de repos, et
                peut imprimer un bulletin, sans avoir à refaire le cours. <Link href="/tarifs" className="font-semibold hover:underline" style={{ color: "var(--greek-gold)" }}>Voir les formules</Link>
              </p>
            </div>
          </FadeInSection>
        </PublicSection>

        <PublicCta secondary={{ href: "/programmes", label: "Voir les programmes" }} />
      </main>
      <Footer />
    </PublicPage>
  );
}
