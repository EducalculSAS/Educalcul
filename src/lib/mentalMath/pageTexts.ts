/** Textes par défaut des pages publiques (modifiables dans l'admin). */
export const PAGE_KEYS = ["index", "tables", "carres", "cubes", "premiers", "entrainement"] as const;
export type PageKey = (typeof PAGE_KEYS)[number];
export interface PageText { title: string; intro: string; faq: { q: string; a: string }[] }

export const PAGE_PATHS: Record<PageKey, string> = {
  index: "/automatismes",
  tables: "/automatismes/tables",
  carres: "/automatismes/carres",
  cubes: "/automatismes/cubes",
  premiers: "/automatismes/nombres-premiers",
  entrainement: "/automatismes/entrainement",
};

export const PAGE_NAMES: Record<PageKey, string> = {
  index: "Automatismes",
  tables: "Tables de multiplication",
  carres: "Carrés",
  cubes: "Cubes",
  premiers: "Nombres premiers",
  entrainement: "S'entraîner",
};

export const DEFAULT_PAGE_TEXTS: Record<PageKey, PageText> = {
  index: {
    title: "Automatismes\u00a0: calcul mental en ligne, gratuit",
    intro: "Le calcul mental du CP à la Terminale : les tables de multiplication, les carrés, les cubes, les nombres premiers et des exercices corrigés tout de suite. Sans compte.",
    faq: [
      { q: "Le calcul mental est-il vraiment gratuit ?", a: "Oui. Les tables, les listes et l'entraînement sont ouverts à tous, sans compte et sans limite de questions." },
      { q: "Combien de temps s'entraîner chaque jour ?", a: "Cinq à dix minutes régulières valent mieux qu'une longue séance par semaine : la mémoire se renforce à chaque retour." },
      { q: "Comment le score est-il gardé ?", a: "Le meilleur score reste enregistré sur l'appareil utilisé. Rien n'est envoyé ni partagé." },
    ],
  },
  tables: {
    title: "Tables de multiplication de 1 à 20",
    intro: "Une grille à parcourir du doigt : la ligne et la colonne s'allument pour lire le produit. Chaque table a aussi sa page, avec une astuce pour la retenir.",
    faq: [
      { q: "Dans quel ordre apprendre les tables ?", a: "Commencez par 2, 5 et 10, puis 3 et 4, ensuite 6, 8 et 9, et terminez par 7. Les tables au-delà de 10 viennent après, comme un entraînement." },
      { q: "Faut-il apprendre les tables jusqu'à 20 ?", a: "L'école demande surtout les tables jusqu'à 10 (et les multiples usuels). Aller jusqu'à 20 aide ensuite en calcul de fractions et en algèbre." },
      { q: "Peut-on imprimer la grille ?", a: "Oui : le bouton « Imprimer » sort la grille seule, sans le reste de la page." },
    ],
  },
  carres: {
    title: "La liste des carrés parfaits",
    intro: "Le carré d'un nombre est ce nombre multiplié par lui-même. Les connaître par cœur fait gagner du temps avec Pythagore, les racines carrées et les identités remarquables.",
    faq: [
      { q: "Qu'est-ce qu'un carré parfait ?", a: "Un entier qui est le carré d'un autre entier : 49 est un carré parfait car 49 = 7 × 7." },
      { q: "Quels carrés faut-il connaître ?", a: "De 1² à 12² dès le collège ; jusqu'à 20² pour être à l'aise au lycée." },
      { q: "Comment trouver le carré suivant ?", a: "On ajoute le nombre impair suivant : 6² = 36, puis 36 + 13 = 49 = 7²." },
    ],
  },
  cubes: {
    title: "La liste des cubes",
    intro: "Le cube d'un nombre est ce nombre multiplié deux fois par lui-même. C'est le volume d'un cube dont le côté mesure ce nombre.",
    faq: [
      { q: "Comment calcule-t-on un cube ?", a: "On multiplie le nombre par son carré : 6³ = 6 × 36 = 216." },
      { q: "Le cube d'un nombre négatif est-il négatif ?", a: "Oui : (−3)³ = (−3) × (−3) × (−3) = −27. Le carré du même nombre, lui, est positif." },
      { q: "Où les cubes servent-ils ?", a: "Pour les volumes, les conversions d'unités (1 m³ = 1 000 dm³), les puissances et la fonction cube au lycée." },
    ],
  },
  premiers: {
    title: "Les nombres premiers",
    intro: "Un nombre premier a exactement deux diviseurs : 1 et lui-même. Testez n'importe quel entier et obtenez sa décomposition en facteurs premiers.",
    faq: [
      { q: "1 est-il un nombre premier ?", a: "Non. Il n'a qu'un seul diviseur, alors qu'un nombre premier en a exactement deux." },
      { q: "Comment savoir si un nombre est premier ?", a: "Il suffit d'essayer les divisions par les nombres premiers jusqu'à sa racine carrée. Si aucune ne tombe juste, il est premier." },
      { q: "À quoi sert la décomposition en facteurs premiers ?", a: "À simplifier les fractions et à trouver le plus grand diviseur commun ou le plus petit multiple commun." },
    ],
  },
  entrainement: {
    title: "Automatismes\u00a0: exercices de calcul mental corrigés",
    intro: "Choisissez votre classe et une compétence, du CP à la Terminale. Chaque réponse est corrigée aussitôt, avec une explication en cas d'erreur. Le mode chrono propose une minute pour en réussir le plus possible.",
    faq: [
      { q: "La correction est-elle fiable ?", a: "Oui : les questions et les réponses sont calculées par le programme, sans intelligence artificielle." },
      { q: "Comment taper un carré ou un nombre négatif ?", a: "Le clavier affiché sous la question a une touche moins et une touche x². Au clavier d'ordinateur, x^2 fonctionne aussi." },
      { q: "Pourquoi ma réponse est-elle refusée alors qu'elle est égale ?", a: "La consigne demande une forme précise : développée et réduite, ou factorisée à fond. Il est alors indiqué que la forme reste à revoir, sans compter d'erreur." },
    ],
  },
};
