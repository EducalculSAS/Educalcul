import Link from "next/link";
import type { ReactNode } from "react";

/** `text` : version sans mise en forme, pour les données structurées, quand `answer` n'est pas une simple chaîne. */
type FAQItem = { question: string; answer: ReactNode; text?: string };
export type FAQSection = { title: string; items: FAQItem[] };

// Données pures partagées entre la page /faq (serveur) et FaqList (client) :
// un module "use client" ne doit exporter que des composants quand il est
// importé depuis un composant serveur, d'où ce fichier séparé sans directive.
export const FAQ_DATA: FAQSection[] = [
  {
    title: "Généralités",
    items: [
      { question: "C'est quoi Educalcul ?", answer: "Educalcul est une plateforme de mathématiques pour les enfants. On y trouve des leçons claires, des exercices, des quiz et un suivi détaillé pour progresser pas à pas." },
      { question: "Pour quels niveaux c'est fait ?", answer: "Le contenu couvre du CP à la Terminale. Le parent choisit le niveau de chaque enfant ; celui-ci voit alors les contenus de sa classe." },
      { question: "Est-ce que ça suit le programme scolaire ?", answer: "Oui, tous les contenus sont alignés sur le programme officiel de l'Éducation Nationale." },
      { question: "Mon enfant peut-il travailler seul ?", answer: "Oui. Les consignes sont courtes, les exercices sont guidés et les corrections expliquées permettent d'avancer sans bloquer." },
      { question: "Sur quels appareils peut-on l'utiliser ?", answer: "Educalcul fonctionne sur ordinateur, tablette et téléphone. Le site s'adapte à toutes les tailles d'écran." },
    ],
  },
  {
    title: "Comptes et accès",
    items: [
      { question: "Comment créer un compte ?", answer: "Cliquez sur Inscription pour créer votre compte parent, puis ajoutez vos enfants. Si les inscriptions ne sont pas encore ouvertes, la page vous l'indique." },
      { question: "Quelle est la différence entre compte Parent et Enfant ?", answer: "Le compte Parent permet de gérer les enfants, les abonnements et de suivre les progrès. Le compte Enfant est dédié aux leçons, exercices et quiz." },
      { question: "J'ai oublié mon mot de passe, que faire ?", answer: "Sur la page de connexion, cliquez sur « Mot de passe oublié ». Vous recevrez un lien par email pour le réinitialiser." },
      { question: "Peut-on changer de niveau en cours d'année ?", answer: "La classe est choisie à la création du compte de l'enfant et monte automatiquement à la rentrée. Au lycée, la voie en maths se règle depuis l'espace parent. Pour corriger une erreur de classe, écrivez-nous." },
    ],
  },
  {
    title: "Cours, exercices & abonnements",
    items: [
      { question: "Qu'est-ce qu'on trouve dans les cours ?", answer: "Des explications claires, des exemples concrets et des activités pour s'entraîner immédiatement après chaque leçon." },
      { question: "Les exercices corrigent-ils les erreurs ?", answer: "Oui, l'enfant voit ce qui est juste ou faux et peut comprendre ses erreurs grâce aux explications détaillées." },
      { question: "Comment suivre les progrès de mon enfant ?", answer: "Le tableau de bord parent affiche l'avancée, les exercices réalisés, les badges obtenus et les points à revoir." },
      {
        question: "Quels abonnements sont proposés ?",
        text: "Plusieurs formules sont disponibles selon vos besoins. Retrouvez tous les détails sur la page Tarifs.",
        answer: (
          <span>
            Plusieurs formules sont disponibles selon vos besoins. Retrouvez tous les détails sur la page{" "}
            <Link href="/tarifs" className="text-[var(--greek-blue)] underline hover:text-[var(--greek-gold)] transition-colors">Tarifs</Link>.
          </span>
        ),
      },
      { question: "L'abonnement se renouvelle-t-il automatiquement ?", answer: "Oui : les formules Solo et Family se renouvellent automatiquement à la fréquence choisie (mensuelle, trimestrielle ou annuelle) jusqu'à résiliation. Vous pouvez annuler à tout moment depuis votre espace parent, sans engagement." },
    ],
  },
];

/** Données structurées construites depuis la page elle-même : recopiées à la main, elles avaient fini par différer. */
export function faqSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_DATA.flatMap((s) => s.items).map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: { "@type": "Answer", text: i.text ?? String(i.answer) },
    })),
  };
}
