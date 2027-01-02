import { between, calc, pick, type Kind } from "../base";

/** Calcul sur les entiers : additions, soustractions, tables, divisions. */
export const CALCULS = {
  add: {
    label: (min, max) => `Additionner des nombres de ${min} à ${max}`,
    range: [1, 10000],
    make: (min, max, rand) => {
      const a = between(rand, min, max), b = between(rand, min, max);
      const tens = Math.floor(b / 10) * 10;
      const how = tens && b % 10 ? `Ajoute d'abord ${tens}, puis ${b % 10} : ${a} + ${tens} = ${a + tens}, puis ${a + tens} + ${b % 10} = ${a + b}.` : `${a} + ${b} = ${a + b}.`;
      return calc(`${a} + ${b}`, a + b, how);
    },
  },
  sub: {
    label: (min, max) => `Soustraire, nombres de ${min} à ${max}`,
    range: [0, 10000],
    make: (min, max, rand) => {
      let a = between(rand, min, max), b = between(rand, min, max);
      if (b > a) [a, b] = [b, a];
      return calc(`${a} − ${b}`, a - b, `Vérifie en ajoutant : ${a - b} + ${b} = ${a}.`);
    },
  },
  complement: {
    label: (_, max) => `Compléments à ${max}`,
    range: [5, 10000],
    fixed: true,
    make: (_, max, rand) => {
      const a = between(rand, 1, max - 1);
      return calc(`${a} + ? = ${max}`, max - a, `De ${a} pour aller à ${max}, il manque ${max - a}.`, "Trouve le complément");
    },
  },
  double: {
    label: (_, max) => `Doubles jusqu'à ${max}`,
    range: [1, 1000],
    make: (min, max, rand) => {
      const a = between(rand, min, max);
      return calc(`Le double de ${a}`, 2 * a, `${a} + ${a} = ${2 * a}.`);
    },
  },
  half: {
    label: (_, max) => `Moitiés jusqu'à ${max}`,
    range: [2, 2000],
    make: (min, max, rand) => {
      const h = between(rand, Math.ceil(min / 2), Math.floor(max / 2));
      return calc(`La moitié de ${2 * h}`, h, `${h} + ${h} = ${2 * h}.`);
    },
  },
  addNear: {
    label: () => "Ajouter 9, 19 ou 29",
    range: [1, 1000],
    make: (min, max, rand) => {
      const a = between(rand, min, max), b = pick(rand, [9, 19, 29]);
      return calc(`${a} + ${b}`, a + b, `Ajoute ${b + 1} puis retire 1 : ${a} + ${b + 1} = ${a + b + 1}.`);
    },
  },
  tables: {
    label: (min, max) => (min === max ? `Table de ${min}` : `Tables de ${min} à ${max}`),
    range: [2, 20],
    make: (min, max, rand) => {
      const a = between(rand, min, max), b = between(rand, 2, 10);
      return calc(`${a} × ${b}`, a * b, `${a} × ${b} = ${a * b}. C'est la table de ${a}.`);
    },
  },
  division: {
    label: (min, max) => (min === max ? `Diviser par ${min}` : `Diviser par ${min} à ${max}`),
    range: [2, 20],
    make: (min, max, rand) => {
      const b = between(rand, min, max), q = between(rand, 2, 10);
      return calc(`${q * b} ÷ ${b}`, q, `On cherche le nombre qui, multiplié par ${b}, donne ${q * b} : ${q} × ${b} = ${q * b}.`);
    },
  },
  timesOne: {
    label: (min, max) => `Multiplier un nombre de ${min} à ${max}`,
    range: [11, 999],
    make: (min, max, rand) => {
      const a = between(rand, min, max), b = between(rand, 3, 9);
      const tens = Math.floor(a / 10) * 10;
      return calc(`${a} × ${b}`, a * b, `Décompose ${a} = ${tens} + ${a % 10} : ${tens} × ${b} = ${tens * b} et ${a % 10} × ${b} = ${(a % 10) * b}, soit ${a * b}.`);
    },
  },
  times25: {
    label: () => "Multiplier par 25 et 50",
    range: [2, 100],
    make: (min, max, rand) => {
      const a = between(rand, min, max), b = pick(rand, [25, 50]);
      return calc(`${a} × ${b}`, a * b, `${b} = 100 ÷ ${100 / b} : ${a} × 100 ÷ ${100 / b} = ${a * b}.`);
    },
  },
  tens: {
    label: () => "Multiplier et diviser des entiers par 10, 100, 1 000",
    range: [2, 10000],
    make: (min, max, rand) => {
      const a = between(rand, min, max), k = pick(rand, [10, 100, 1000]);
      return rand() < 0.5
        ? calc(`${a} × ${k}`, a * k, `On ajoute ${String(k).length - 1} zéro(s) : ${a * k}.`)
        : calc(`${a * k} ÷ ${k}`, a, `On enlève ${String(k).length - 1} zéro(s) : ${a}.`);
    },
  },
  hole: {
    label: (_, max) => `Nombre manquant, jusqu'à ${max}`,
    range: [5, 1000],
    make: (min, max, rand) => {
      const total = between(rand, Math.max(min, 5), max), a = between(rand, 1, total - 1);
      return calc(`? + ${a} = ${total}`, total - a, `On cherche l'écart : ${total} − ${a} = ${total - a}.`, "Trouve le nombre manquant");
    },
  },
} satisfies Record<string, Kind>;
