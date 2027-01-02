/** Une astuce propre à chaque table, pour les pages /calcul-mental/tables/[n]. */
export const TABLE_TIPS: Record<number, string> = {
  2: "Multiplier par 2, c'est prendre le double : on ajoute le nombre à lui-même. Tous les résultats sont pairs.",
  3: "La somme des chiffres d'un multiple de 3 est elle-même un multiple de 3 : 3 × 14 = 42, et 4 + 2 = 6.",
  4: "Multiplier par 4, c'est doubler deux fois : pour 4 × 13, on passe à 26 puis à 52.",
  5: "Les résultats finissent toujours par 0 ou 5. On peut aussi multiplier par 10 puis prendre la moitié.",
  6: "La table de 6 est le double de celle de 3. Un multiple de 6 est à la fois pair et multiple de 3.",
  7: "La table de 7 se construit à partir de deux tables connues : 7 × n = 5 × n + 2 × n.",
  8: "Multiplier par 8, c'est doubler trois fois : 8 × 7 donne 14, 28 puis 56.",
  9: "Multiplier par 9, c'est multiplier par 10 puis retirer le nombre : 9 × 8 = 80 − 8. La somme des chiffres est un multiple de 9.",
  10: "On décale les chiffres d'un rang vers la gauche : le résultat d'un entier finit par 0.",
  11: "Jusqu'à 9, on répète le chiffre (11 × 7 = 77). Avec deux chiffres, on écrit leur somme au milieu : 11 × 13 = 143.",
  12: "12 × n = 10 × n + 2 × n. C'est la table des douzaines et des mois de l'année.",
  13: "13 × n = 10 × n + 3 × n : pour 13 × 7, 70 + 21 = 91.",
  14: "La table de 14 est le double de celle de 7.",
  15: "15 × n, c'est 10 × n plus sa moitié : 15 × 8 = 80 + 40 = 120. On retrouve les quarts d'heure.",
  16: "Multiplier par 16, c'est doubler quatre fois. Ses premiers résultats contiennent des puissances de 2.",
  17: "17 × n = 10 × n + 7 × n, ou encore 20 × n − 3 × n.",
  18: "18 × n = 20 × n − 2 × n : pour 18 × 6, 120 − 12 = 108. C'est aussi le double de la table de 9.",
  19: "19 × n = 20 × n − n : on double, on multiplie par 10, puis on retire le nombre.",
  20: "On double puis on multiplie par 10 : 20 × 13 = 260.",
};

/** Titre, introduction et questions de la page d'une table, calculés : différents d'une table à l'autre. */
export function tablePage(n: number) {
  const tip = TABLE_TIPS[n];
  return {
    tip,
    title: `Table de multiplication de ${n}`,
    intro: `La table de ${n} en entier, de ${n} × 1 = ${n} à ${n} × 10 = ${n * 10} et au-delà, avec une astuce pour la retenir et les divisions correspondantes.`,
    faq: [
      { q: `Combien font ${n} × 7 et ${n} × 8 ?`, a: `${n} × 7 = ${n * 7} et ${n} × 8 = ${n * 8}. On passe de l'un à l'autre en ajoutant ${n}.` },
      { q: `Comment retenir la table de ${n} ?`, a: tip },
      { q: `${n * 12} est-il dans la table de ${n} ?`, a: `Oui : ${n * 12} = ${n} × 12, donc ${n * 12} ÷ ${n} = 12.` },
    ],
  };
}
