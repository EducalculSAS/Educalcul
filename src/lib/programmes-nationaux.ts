/**
 * Liste des programmes de la page /programmes. Les niveaux qui ont leur page reprennent les notions de
 * `lib/seo/levels.ts` (une seule source) ; seuls les trois niveaux sans page sont écrits ici.
 */
import { LEVEL_PAGES } from "@/lib/seo/levels";

export interface ProgrammeEntry {
  level: string;
  label: string;
  themes: { titre: string; notions: string[] }[];
}

const SANS_PAGE: ProgrammeEntry[] = [
  {
    level: "1ere-generale",
    label: "Première Générale (enseignement scientifique)",
    themes: [
      { titre: "Automatismes", notions: ["Calcul numérique et algébrique", "Proportions, pourcentages et évolutions", "Lire des graphiques"] },
      { titre: "Phénomènes d'évolution", notions: ["Fonctions affines", "Suites arithmétiques", "Suites géométriques", "Fonctions exponentielles", "Second degré"] },
      { titre: "Phénomènes aléatoires", notions: ["Statistiques", "Probabilités conditionnelles", "Indépendance et répétition"] },
    ],
  },
  {
    level: "terminale-generale-expertes",
    label: "Terminale Générale (maths expertes)",
    themes: [
      { titre: "Nombres complexes", notions: ["Forme algébrique, conjugué, module et argument", "Forme trigonométrique et exponentielle", "Équations polynomiales", "Racines n-ièmes de l'unité", "Applications à la géométrie"] },
      { titre: "Arithmétique", notions: ["Divisibilité, division euclidienne et congruences", "PGCD, théorèmes de Bézout et de Gauss", "Nombres premiers, petit théorème de Fermat"] },
      { titre: "Graphes et matrices", notions: ["Calcul matriciel", "Graphes", "Chaînes de Markov"] },
    ],
  },
  {
    level: "terminale-generale-complementaires",
    label: "Terminale Générale (maths complémentaires)",
    themes: [
      { titre: "Analyse", notions: ["Suites et modèles d'évolution", "Continuité, dérivation et convexité", "Fonction logarithme", "Primitives et équations différentielles", "Calcul intégral"] },
      { titre: "Probabilités et statistiques", notions: ["Lois discrètes : uniforme, Bernoulli, binomiale, géométrique", "Lois à densité : uniforme et exponentielle", "Statistique à deux variables et ajustement"] },
    ],
  },
];

/** Dans l'ordre des classes. */
const ORDRE = [
  "cp", "ce1", "ce2", "cm1", "cm2", "6eme", "5eme", "4eme", "3eme", "2nde", "1ere-generale-maths", "1ere-generale",
  "terminale-generale-maths", "terminale-generale-expertes", "terminale-generale-complementaires",
];

export const PROGRAMMES_NATIONAUX: ProgrammeEntry[] = ORDRE.map((level) => {
  const page = LEVEL_PAGES.find((l) => l.appLevel === level);
  if (!page) return SANS_PAGE.find((p) => p.level === level)!;
  return { level, label: page.name, themes: page.domains.map((d) => ({ titre: d.name, notions: d.chapters })) };
});
