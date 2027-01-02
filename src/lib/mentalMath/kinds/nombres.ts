import { between, calc, num, pick, wrap, type Kind } from "../base";
import { gcd, superscript } from "../numbers";

const power = (base: number, e: number) =>
  calc(`${wrap(base)}${superscript(e)}`, base ** e, `${wrap(base)}${superscript(e)} = ${Array.from({ length: e }, () => wrap(base)).join(" × ")} = ${num(base ** e)}.`);
const nonZero = (rand: () => number, max: number) => between(rand, 1, max) * (rand() < 0.5 ? -1 : 1);

/** Décimaux, fractions, pourcentages, relatifs, puissances. */
export const NOMBRES = {
  decimals: {
    label: (_, max) => `Additionner et soustraire des décimaux jusqu'à ${max}`,
    range: [1, 1000],
    make: (min, max, rand) => {
      let a = between(rand, min * 10, max * 10), b = between(rand, min * 10, max * 10);
      const plus = rand() < 0.5;
      if (!plus && b > a) [a, b] = [b, a];
      // Calcul en dixièmes entiers : pas d'erreur d'arrondi.
      const value = (plus ? a + b : a - b) / 10;
      return calc(`${num(a / 10)} ${plus ? "+" : "−"} ${num(b / 10)}`, value, `Aligne les virgules : on compte en dixièmes, ${a} ${plus ? "+" : "−"} ${b} = ${plus ? a + b : a - b} dixièmes.`);
    },
  },
  decimalTimes: {
    label: (_, max) => `Multiplier un décimal (jusqu'à ${max}) par un entier`,
    range: [1, 100],
    make: (min, max, rand) => {
      const a = between(rand, min * 10, max * 10), b = between(rand, 2, 9);
      return calc(`${num(a / 10)} × ${b}`, (a * b) / 10, `${a} × ${b} = ${a * b} dixièmes, soit ${num((a * b) / 10)}.`);
    },
  },
  decimalTens: {
    label: () => "Multiplier et diviser des décimaux par 10, 100, 1 000",
    range: [1, 1000],
    make: (min, max, rand) => {
      const a = between(rand, min * 10, max * 10), k = pick(rand, [10, 100, 1000]);
      const times = rand() < 0.5;
      const value = times ? (a * k) / 10 : a / (10 * k);
      return calc(`${num(a / 10)} ${times ? "×" : "÷"} ${k}`, value, `La virgule se déplace de ${String(k).length - 1} rang(s) vers la ${times ? "droite" : "gauche"} : ${num(value)}.`);
    },
  },
  fractionOf: {
    label: (_, max) => `Fraction d'une quantité (parts jusqu'à ${max})`,
    range: [2, 100],
    make: (min, max, rand) => {
      const d = pick(rand, [2, 3, 4, 5, 10]), n = between(rand, 1, d - 1), part = between(rand, min, max);
      return calc(`${n}/${d} de ${d * part}`, n * part, `${d * part} ÷ ${d} = ${part}, puis ${part} × ${n} = ${n * part}.`);
    },
  },
  percent: {
    label: (_, max) => `Pourcentages usuels de nombres jusqu'à ${max}`,
    range: [20, 10000],
    make: (min, max, rand) => {
      const p = pick(rand, [10, 20, 25, 50, 75]), base = 20 * between(rand, Math.ceil(min / 20), Math.floor(max / 20));
      return calc(`${p} % de ${base}`, (p * base) / 100, `${p} % de ${base} = ${base} × ${p} ÷ 100 = ${(p * base) / 100}.`);
    },
  },
  evolution: {
    label: () => "Hausses et baisses en pourcentage",
    range: [20, 10000],
    make: (min, max, rand) => {
      const p = pick(rand, [5, 10, 20, 25, 50]), base = 20 * between(rand, Math.ceil(min / 20), Math.floor(max / 20));
      const up = rand() < 0.5, value = (base * (100 + (up ? p : -p))) / 100;
      return calc(`${base} ${up ? "augmenté" : "diminué"} de ${p} %`, value, `On multiplie par ${num((100 + (up ? p : -p)) / 100)} : ${value}.`);
    },
  },
  priorities: {
    label: (_, max) => `Priorités opératoires (nombres jusqu'à ${max})`,
    range: [2, 100],
    make: (min, max, rand) => {
      const a = between(rand, min, max), b = between(rand, min, max), c = between(rand, 2, 9);
      return calc(`${a} + ${b} × ${c}`, a + b * c, `La multiplication d'abord : ${b} × ${c} = ${b * c}, puis ${a} + ${b * c} = ${a + b * c}.`);
    },
  },
  relativeAdd: {
    label: (_, max) => `Additionner et soustraire des relatifs jusqu'à ${max}`,
    range: [2, 1000],
    make: (_, max, rand) => {
      const a = nonZero(rand, max), b = nonZero(rand, max), plus = rand() < 0.5;
      const value = plus ? a + b : a - b;
      return calc(`${num(a)} ${plus ? "+" : "−"} ${wrap(b)}`, value, plus ? `${num(a)} + ${wrap(b)} = ${num(value)}.` : `Soustraire, c'est ajouter l'opposé : ${num(a)} + ${wrap(-b)} = ${num(value)}.`);
    },
  },
  relativeMul: {
    label: (_, max) => `Multiplier et diviser des relatifs jusqu'à ${max}`,
    range: [2, 20],
    make: (_, max, rand) => {
      const a = nonZero(rand, max), b = nonZero(rand, max);
      const rule = "Même signe : résultat positif ; signes contraires : résultat négatif.";
      return rand() < 0.5 ? calc(`${wrap(a)} × ${wrap(b)}`, a * b, rule) : calc(`${wrap(a * b)} ÷ ${wrap(b)}`, a, rule);
    },
  },
  squares: {
    label: (_, max) => `Carrés jusqu'à ${max}²`,
    range: [2, 30],
    make: (min, max, rand) => power(between(rand, min, max), 2),
  },
  cubes: {
    label: (_, max) => `Cubes jusqu'à ${max}³`,
    range: [2, 20],
    make: (min, max, rand) => power(between(rand, min, max), 3),
  },
  powers: {
    label: (_, max) => `Puissances de 2 et de 10 (exposant jusqu'à ${max})`,
    range: [2, 10],
    make: (min, max, rand) => power(pick(rand, [2, 10]), between(rand, min, max)),
  },
  powerRules: {
    label: () => "Règles sur les puissances",
    range: [1, 4],
    make: (min, max, rand) => {
      const base = pick(rand, [2, 3, 5]), m = between(rand, min, max), n = between(rand, 1, 2);
      return rand() < 0.5
        ? calc(`${base}${superscript(m)} × ${base}${superscript(n)}`, base ** (m + n), `On ajoute les exposants : ${base}${superscript(m + n)} = ${base ** (m + n)}.`)
        : calc(`${base}${superscript(m + n)} ÷ ${base}${superscript(n)}`, base ** m, `On soustrait les exposants : ${base}${superscript(m)} = ${base ** m}.`);
    },
  },
  roots: {
    label: (_, max) => `Racines carrées jusqu'à √${max * max}`,
    range: [1, 30],
    make: (min, max, rand) => {
      const a = between(rand, min, max);
      return calc(`√${a * a}`, a, `${a} × ${a} = ${a * a}.`);
    },
  },
  gcd: {
    label: (_, max) => `PGCD de nombres (facteur commun jusqu'à ${max})`,
    range: [2, 50],
    make: (min, max, rand) => {
      const g = between(rand, min, max), a = between(rand, 2, 7);
      let b = between(rand, 2, 9);
      while (gcd(a, b) !== 1) b++;
      return calc(`PGCD de ${g * a} et ${g * b}`, g, `${g * a} = ${g} × ${a} et ${g * b} = ${g} × ${b}, et ${a} et ${b} n'ont plus de diviseur commun.`);
    },
  },
} satisfies Record<string, Kind>;
