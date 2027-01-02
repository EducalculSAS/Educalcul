/** Les thèmes d'entraînement du calcul mental et les classes visées par défaut (réglables dans l'admin). */
export const THEME_IDS = [
  "addition", "soustraction", "multiplication", "division", "puissances",
  "equations", "developpement", "factorisation", "identites",
] as const;
export type ThemeId = (typeof THEME_IDS)[number];

const PRIMAIRE = ["cp", "ce1", "ce2", "cm1", "cm2", "6eme"];
const TABLES = ["ce1", "ce2", "cm1", "cm2", "6eme", "5eme"];
const PREMIERES = ["1ere-generale", "1ere-generale-maths"];
const TERMINALES = ["terminale-generale-maths", "terminale-generale-expertes", "terminale-generale-complementaires"];
const ALGEBRE = ["3eme", "2nde", ...PREMIERES, ...TERMINALES];

export const THEMES: Record<ThemeId, { label: string; description: string; example: string; levels: string[] }> = {
  addition: { label: "Addition", description: "Ajouter de tête, des petits nombres aux nombres à trois chiffres.", example: "47 + 38", levels: PRIMAIRE },
  soustraction: { label: "Soustraction", description: "Retrancher de tête, jusqu'aux résultats négatifs au niveau difficile.", example: "83 − 27", levels: PRIMAIRE },
  multiplication: { label: "Multiplication", description: "Les tables, puis les produits d'un nombre à deux chiffres.", example: "14 × 7", levels: TABLES },
  division: { label: "Division", description: "Des divisions qui tombent juste, pour relire les tables à l'envers.", example: "96 ÷ 8", levels: TABLES },
  puissances: { label: "Puissances", description: "Carrés, cubes, puissances de 2 et de 10, signes et règles de calcul.", example: "2⁵", levels: ["5eme", "4eme", "3eme", "2nde"] },
  equations: { label: "Équations", description: "Trouver x dans une équation du premier degré, solution entière.", example: "3x + 5 = 20", levels: ["4eme", ...ALGEBRE] },
  developpement: { label: "Développement", description: "Supprimer les parenthèses et réduire.", example: "(x + 3)(x − 5)", levels: ["4eme", "3eme", "2nde"] },
  factorisation: { label: "Factorisation", description: "Écrire une somme sous la forme d'un produit.", example: "6x + 15", levels: ALGEBRE },
  identites: { label: "Identités remarquables", description: "Les trois identités, dans les deux sens.", example: "(x + 7)²", levels: ALGEBRE },
};
