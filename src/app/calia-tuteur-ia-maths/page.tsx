import CrossMark from "@/components/ui/CrossMark";
import CheckMark from "@/components/ui/CheckMark";
import Emblem3D from "@/components/Emblem3D";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GlassButton from "@/components/ui/GlassButton";
import SignupButton from "@/components/public/SignupButton";
import { fetchSignupsOpen } from "@/components/public/fetchSignupsOpen";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import SeoFaq from "@/components/seo/SeoFaq";
import CaliaChatDemo from "@/components/offres/CaliaChatDemo";
import QuickFacts from "@/components/seo/QuickFacts";
import FadeInSection from "@/components/home/FadeInSection";
import { PublicCta, PublicHero, PublicPage, PublicSection } from "@/components/public/PublicPage";
import { socialMeta } from "@/lib/seo/meta";

const BASE = "https://educalcul.com";
const TITLE = "Calia : tuteur IA pour apprendre les mathématiques";
const DESCRIPTION = "Calia, le tuteur IA d'Educalcul, aide l'élève en maths du CP à la Terminale par questions et indices, sans donner la réponse : aide pendant les exercices, classe vocale.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: `${BASE}/calia-tuteur-ia-maths` },
  ...socialMeta({ title: TITLE, description: DESCRIPTION, path: "/calia-tuteur-ia-maths" }),
};

const FEATURES = [
  { icon: "chat" as const, title: "Pendant les exercices", subtitle: "Une bulle d'aide toujours là", text: "L'élève explique où il bloque, Calia l'aide à avancer, sans faire à sa place." },
  { icon: "cap" as const, title: "Le mode classe", subtitle: "Une séance vocale au tableau", text: "Calia explique, l'élève répond et peut dessiner sa démarche, puis reçoit un résumé." },
  { icon: "family" as const, title: "Pour les parents", subtitle: "Un bilan de progression", text: "Le parent peut obtenir une analyse de la progression de son enfant depuis son espace." },
];

const DOES = [
  "Pose des questions pour faire avancer le raisonnement",
  "Donne un indice adapté à l'erreur de l'élève",
  "Réexplique une notion autrement si besoin",
  "S'adapte au niveau de l'élève, du CP à la Terminale",
];
const DOES_NOT = [
  "Donner directement la réponse d'un exercice",
  "Faire un devoir à la place de l'élève",
  "Juger ou décourager l'élève",
];

const FAQ = [
  { q: "Calia donne-t-elle les réponses ?", a: "Non. Calia suit une méthode socratique : elle pose des questions et donne des indices pour que l'élève trouve la solution lui-même. C'est ce qui permet de savoir refaire seul ensuite." },
  { q: "Pour quels niveaux Calia fonctionne-t-elle ?", a: "Pour tous les niveaux d'Educalcul, du CP à la Terminale. Elle tient compte du niveau de l'élève dans ses explications." },
  { q: "Calia remplace-t-elle un professeur ?", a: "Non. Calia est une aide pour s'entraîner et débloquer une difficulté entre deux cours ; elle complète le travail de la classe." },
  { q: "Toutes les fonctions de Calia sont-elles incluses ?", a: "Les fonctions disponibles dépendent de la formule choisie : le détail est sur la page Tarifs. L'essai gratuit de 7 jours, réservé au premier abonnement, permet de tester." },
  { q: "Les parents peuvent-ils suivre ce que fait leur enfant ?", a: "Oui, l'espace parent montre l'activité et les résultats, et peut proposer une analyse de la progression." },
];

// ISR : régénérée au plus toutes les 6 h, et tout de suite quand l'admin ouvre ou coupe les inscriptions.
export const revalidate = 21600;

export default async function CaliaPage() {
  const signupsOpen = await fetchSignupsOpen();
  return (
    <PublicPage>
      <Navbar />
      <main className="flex-grow pt-[64px]">
        <Breadcrumbs hidden items={[{ name: "Accueil", href: "/" }, { name: "Calia", href: "/calia-tuteur-ia-maths" }]} />
        <PublicHero
          eyebrow="Tuteur IA de mathématiques"
          title="Calia"
          intro="Calia accompagne l'élève du CP à la Terminale. Plutôt que de donner la réponse, elle pose les bonnes questions pour qu'il comprenne et sache refaire seul."
          actions={
            <>
              <SignupButton open={signupsOpen} variant="gold" className="font-[family-name:var(--font-display)] font-bold text-sm">
                <span className="inline-flex items-center gap-2">Essayer gratuitement <ArrowRight className="w-4 h-4" /></span>
              </SignupButton>
              <GlassButton href="#essayer-calia" variant="light" className="font-[family-name:var(--font-display)] font-semibold text-sm">Parler à Calia</GlassButton>
            </>
          }
          aside={
            <div className="flex flex-col gap-3 text-sm" aria-label="Exemple d'échange avec Calia">
              {[
                { me: true, text: "Je ne sais pas simplifier 6/8…" },
                { me: false, text: "Par quel nombre peux-tu diviser à la fois 6 et 8 ?" },
                { me: true, text: "Par 2 ! Ça fait 3/4." },
                { me: false, text: "Exactement. Et peux-tu aller plus loin ?" },
              ].map((b) => (
                <div key={b.text} className={`flex items-end gap-2 ${b.me ? "justify-end" : ""}`}>
                  {!b.me && <Image src="/logoAI.png" alt="Calia" width={24} height={24} className="w-6 h-6 object-contain" />}
                  <p className={`max-w-[80%] px-4 py-3 rounded-[22px] ${b.me ? "rounded-br-md bg-[var(--greek-gold)] text-[var(--greek-blue)] font-semibold" : "rounded-bl-md bg-white/10 text-white/90"}`}>{b.text}</p>
                </div>
              ))}
            </div>
          }
        />

        <PublicSection tight>
          <QuickFacts
            look="dialogue"
            title="Calia en bref"
            facts={[
              { label: "Qu'est-ce que Calia ?", value: "Le tuteur IA d'Educalcul pour les mathématiques, du CP à la Terminale." },
              { label: "Comment aide-t-elle ?", value: "Par la méthode socratique : elle pose des questions et donne des indices pour que l'élève trouve la solution lui-même." },
              { label: "Que fait-elle ?", value: "Aide pendant les cours et exercices, séance vocale en mode classe, et analyse de progression pour les parents." },
              { label: "Que ne fait-elle pas ?", value: "Donner directement la réponse d'un exercice ou faire un devoir à la place de l'élève." },
              { label: "Tarif", value: "Les fonctions disponibles dépendent de la formule (voir la page Tarifs). 7 jours d'essai gratuits, sans engagement." },
            ]}
          />
        </PublicSection>

        <PublicSection eyebrow="Ce que fait Calia" title="Trois façons d'être aidé," highlight="une seule règle." intro="Comprendre plutôt que recopier : c'est l'élève qui trouve, Calia l'y amène.">
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            {FEATURES.map((f, i) => (
              <FadeInSection key={f.title} delayMs={i * 80} className={`flex items-end gap-3 ${i % 2 ? "flex-row-reverse" : ""}`}>
                <span className="shrink-0"><Emblem3D kind={f.icon} size={48} float={false} /></span>
                <div className={`max-w-md px-6 py-4 text-white rounded-[26px] ${i % 2 ? "rounded-br-md bg-[#7a6324]" : "rounded-bl-md bg-[var(--greek-blue)]"}`}>
                  <h3 className="font-[family-name:var(--font-display)] font-bold text-lg">{f.title}</h3>
                  <p className="text-xs font-semibold mb-2 text-white/75">{f.subtitle}</p>
                  <p className="text-sm leading-relaxed text-white/90">{f.text}</p>
                </div>
              </FadeInSection>
            ))}
          </div>
        </PublicSection>

        <PublicSection eyebrow="Méthode socratique" title="Calia guide," highlight="l'élève trouve.">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <FadeInSection className="border-t-2 border-green-700 pt-5">
              <h3 className="font-[family-name:var(--font-display)] font-bold text-xl mb-4 flex items-center gap-2" style={{ color: "var(--greek-blue)" }}>
                <ShieldCheck className="w-5 h-5 text-green-700" aria-hidden="true" /> Calia…
              </h3>
              <ul className="space-y-2.5">
                {DOES.map((d) => <li key={d} className="flex items-start gap-2.5 text-sm" style={{ color: "var(--text-muted)" }}><CheckMark className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />{d}</li>)}
              </ul>
            </FadeInSection>
            <FadeInSection delayMs={100} className="border-t-2 border-red-600 pt-5">
              <h3 className="font-[family-name:var(--font-display)] font-bold text-xl mb-4 flex items-center gap-2" style={{ color: "var(--greek-blue)" }}>
                <CrossMark className="w-5 h-5 text-red-600" aria-hidden="true" /> Calia ne va pas…
              </h3>
              <ul className="space-y-2.5">
                {DOES_NOT.map((d) => <li key={d} className="flex items-start gap-2.5 text-sm" style={{ color: "var(--text-muted)" }}><CrossMark className="w-4 h-4 mt-0.5 shrink-0 text-red-600" aria-hidden="true" />{d}</li>)}
              </ul>
            </FadeInSection>
          </div>
        </PublicSection>

        <PublicSection id="essayer-calia" eyebrow="Essayez sans compte" title="Pose une question" highlight="à Calia." intro="Elle te répond comme dans l'espace élève (nombre de messages limité).">
          <div className="flex justify-center"><CaliaChatDemo signupsOpen={signupsOpen} /></div>
        </PublicSection>

        <PublicSection eyebrow="Questions fréquentes" title="Tout savoir sur Calia">
          <div className="max-w-3xl mx-auto">
            <SeoFaq items={FAQ} />
            <p className="text-sm text-center mt-6" style={{ color: "var(--text-muted)" }}>
              Voir aussi <Link href="/programmes" className="font-semibold hover:underline" style={{ color: "var(--greek-gold-text)" }}>les programmes par niveau</Link> et <Link href="/tarifs" className="font-semibold hover:underline" style={{ color: "var(--greek-gold-text)" }}>les tarifs</Link>.
            </p>
          </div>
        </PublicSection>

        <PublicCta title="Apprendre les maths avec Calia" secondary={{ href: "/tarifs", label: "Comparer les formules" }} />
      </main>
      <Footer />
    </PublicPage>
  );
}
