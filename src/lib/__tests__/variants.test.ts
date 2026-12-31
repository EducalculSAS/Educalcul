import { describe, expect, it } from "vitest";
import { evaluate as compute } from "mathjs";
import { makeVariant, varyQuestion } from "@/lib/variant";
import type { Question } from "@/lib/variant/types";
import { canTryVariant, countedAttempts, parseVariantId, pointsByBlock, variantId } from "@/lib/variants";

/** Calculs vérifiés par mathjs, un moteur indépendant de celui qui les fabrique. */
const value = (text: string) =>
  Number(compute(text.replace(/<[^>]*>|\$/g, "").replace(/\{,\}|,/g, ".").replace(/\\[,;]|(?<=\d) (?=\d{3})/g, "").replace(/\\[dt]?frac\{(-?[\d.]+)\}\{([\d.]+)\}/g, "(($1)/($2))").replace(/\\times|×/g, "*").replace(/\\div|÷/g, "/").replace(/[{}]/g, (c) => (c === "{" ? "(" : ")"))));
const numbersIn = (text: string) => (text.replace(/<[^>]*>/g, " ").match(/\d+(?:,\d+)?/g) ?? []).map((n) => Number(n.replace(",", ".")));

/** 200 graines : chaque variante obtenue est vérifiée, et il y en a presque toujours une. */
function many(q: Question, check: (v: Question) => void) {
  let done = 0;
  for (let seed = 0; seed < 200; seed++) {
    const next = varyQuestion(q, `graine-${seed}`);
    if (!next) continue;
    done++;
    expect(JSON.stringify(next)).not.toBe(JSON.stringify(q));
    check(next);
  }
  expect(done).toBeGreaterThan(190);
}

describe("variante à la volée : réponses justes", () => {
  it("calcul saisi, avec priorités et virgules", () => {
    for (const math of ["38 + 19", "3 + 4 \\times 2", "(30 - 18) \\div 3", "7{,}2 - 9", "\\dfrac{2}{7} + \\dfrac{3}{7}", "6 \\times 749"]) {
      const answer = value(math);
      const written = math.includes("frac") ? "\\frac{5}{7}" : String(Math.round(answer * 100) / 100).replace(".", ",");
      many({ id: "a", type: "text_input", content: `<p>Calcule $${math}$.</p>`, correctAnswer: written }, (v) => {
        const shown = /\$(.*)\$/.exec(v.content!)![1];
        expect(value(String(v.correctAnswer))).toBeCloseTo(value(shown), 9);
      });
    }
  });

  it("choix : une seule bonne réponse, les autres fausses et différentes", () => {
    many({ id: "b", type: "single_choice", text: "<p>Combien vaut $7 \\times 8$ ?</p>", options: ["56", "48", "54", "63"], correctAnswer: "56" }, (v) => {
      const answer = value(/\$(.*)\$/.exec(v.text!)![1]);
      expect(v.options!.filter((o) => Number(o) === answer)).toEqual([v.correctAnswer]);
      expect(new Set(v.options).size).toBe(4);
      expect(v.options!.every((o) => Number(o) >= 0)).toBe(true);
    });
  });

  it("vrai ou faux : la vérité ne change pas", () => {
    for (const [stem, truth] of [["$46 + 29 = 75$.", true], ["$20 - 10 = 11$", false], ["$0{,}7 \\lt \\dfrac{3}{4}$", true], ["27 + 10 fait 37.", true]] as const) {
      many({ id: "c", type: "true_false", content: `<p>${stem}</p>`, correctAnswer: truth ? "Vrai" : "Faux" }, (v) => {
        const text = v.content!.replace(/<[^>]*>|\$|\.$/g, "").replace(/\.<\/p>/, "").replace("fait", "=").replace("\\lt", "<");
        const [left, sign, right] = text.split(/\s(=|<)\s/);
        const holds = sign === "=" ? Math.abs(value(left) - value(right)) < 1e-9 : value(left) < value(right);
        expect(holds).toBe(truth);
      });
    }
  });

  it("équation, substitution, moyenne, fraction irréductible", () => {
    many({ id: "d", type: "text_input", content: "<p>Résous $6x+5=47$.</p>", correctAnswer: "7" }, (v) => {
      const [a, b, c] = numbersIn(v.content!);
      expect(a * Number(v.correctAnswer) + b).toBe(c);
    });
    many({ id: "e", type: "text_input", content: "<p>Calcule $x^2 + 2x - 3$ pour $x = 4$.</p>", correctAnswer: "21" }, (v) => {
      const [, k, c, x] = numbersIn(v.content!);
      expect(Number(v.correctAnswer)).toBe(x * x + k * x - c);
    });
    many({ id: "f", type: "text_input", content: "<p>Quelle est la moyenne des notes 8, 10, 12 et 10 ?</p>", correctAnswer: "10" }, (v) => {
      const notes = numbersIn(v.content!);
      expect(Number(String(v.correctAnswer).replace(",", "."))).toBeCloseTo(notes.reduce((s, n) => s + n, 0) / notes.length, 9);
    });
    many({ id: "g", type: "single_choice", text: "<p>Quelle est la forme irréductible de $\\frac{45}{60}$ ?</p>", options: ["$\\frac{3}{4}$", "$\\frac{9}{12}$", "$\\frac{15}{20}$", "$\\frac{4}{3}$"], correctAnswer: "$\\frac{3}{4}$" }, (v) => {
      const target = value(/\$(.*)\$/.exec(v.text!)![1]);
      const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
      const good = v.options!.filter((o) => {
        const [n, d] = numbersIn(o);
        return Math.abs(n / d - target) < 1e-9 && gcd(n, d) === 1;
      });
      expect(good).toEqual([v.correctAnswer]);
    });
  });

  it("association et mise en ordre", () => {
    many({ id: "h", type: "matching", content: "<p>Relie chaque calcul à son résultat.</p>", pairs: [{ left: "$6 \\times 4$", right: "24" }, { left: "$5 \\times 5$", right: "25" }, { left: "$7 \\times 6$", right: "42" }] }, (v) => {
      for (const p of v.pairs!) expect(value(p.left)).toBe(Number(p.right));
      expect(new Set(v.pairs!.map((p) => p.right)).size).toBe(3);
    });
    many({ id: "i", type: "ordering", content: "<p>Range ces nombres du plus petit au plus grand.</p>", items: ["1,052", "1,25", "1,45", "1,5"] }, (v) => {
      const list = v.items!.map((i) => value(i));
      expect([...list].sort((a, b) => a - b)).toEqual(list);
    });
  });

  it("problème rédigé : l'explication recalculée suit les nouveaux nombres", () => {
    many({ id: "j", type: "text_input", content: "<p>Il y a 6 tables de 4 élèves, et 3 élèves en plus. Combien d'élèves ?</p>", correctAnswer: "27", explanation: "<p>$6 \\times 4 = 24$, puis $24 + 3 = 27$.</p>" }, (v) => {
      const [tables, seats, more] = numbersIn(v.content!);
      expect(Number(v.correctAnswer)).toBe(tables * seats + more);
    });
  });
});

describe("dans le doute, la question n'est pas transformée", () => {
  const q = (content: string, correctAnswer: string, explanation = "", more: Partial<Question> = {}) =>
    varyQuestion({ id: "x", type: "text_input", content, correctAnswer, explanation, ...more }, "g");

  it("réponse enregistrée que le moteur ne retrouve pas", () => {
    expect(q("<p>Calcule $38 + 19$.</p>", "58")).toBeNull();
  });
  it("consigne inconnue, figure, ou exposant seul", () => {
    expect(q("<p>Calcule $38 + 19$ et donne le chiffre des unités.</p>", "7")).toBeNull();
    expect(q('<p>Calcule $3 + 4$.</p><figure data-edufig="x"></figure>', "7")).toBeNull();
    expect(q("<p>Calcule $u_3$.</p>", "24")).toBeNull();
  });
  it("nombre employé deux fois : ce peut être une constante (60 minutes)", () => {
    expect(q("<p>Une voiture fait 90 km en une fois. Combien pour 60 km ?</p>", "40", "<p>$\\dfrac{60 \\times 60}{90} = 40$.</p>")).toBeNull();
  });
  it("nombre imposé (arêtes d'un cube, valeur d'un billet) ou total déjà donné", () => {
    expect(q("<p>Un cube a 12 arêtes de 5 cm. Longueur totale ?</p>", "60", "<p>$12 \\times 5 = 60$.</p>")).toBeNull();
    expect(q("<p>Il paie 35 € avec un billet de 50 €. Monnaie ?</p>", "15", "<p>$50 - 35 = 15$.</p>")).toBeNull();
    expect(q("<p>28 élèves ont 7 et 42 ont 12. Moyenne des 70 élèves ?</p>", "10", "<p>$\\dfrac{28 \\times 7 + 42 \\times 12}{70} = 10$.</p>")).toBeNull();
  });
  it("explication qui ajoute un nombre absent de l'énoncé", () => {
    expect(q("<p>Un triangle a des côtés de 5 cm. Son tour ?</p>", "15", "<p>$3 \\times 5 = 15$.</p>")).toBeNull();
  });
});

describe("contenu entier", () => {
  const block = (id: string, content: string, correctAnswer: string) => ({ id, type: "text_input", content, correctAnswer });
  const sums = [block("1", "<p>Calcule $12 + 29$.</p>", "41"), block("2", "<p>Calcule $7 \\times 8$.</p>", "56"), block("3", "<p>Calcule $90 - 31$.</p>", "59")];
  const text = block("4", "<p>Comment s'appelle ce nombre ?</p>", "un");

  it("seules les questions transformées restent, et la graine redonne la même variante", () => {
    const content = [{ id: "p", blocks: [{ id: "t", type: "text" }, ...sums, text] }];
    const first = makeVariant("exercise", content, "7:exercise:1");
    expect(first).toMatchObject({ done: 3, total: 4 });
    expect((first!.content[0] as { blocks: unknown[] }).blocks).toHaveLength(3);
    expect(makeVariant("exercise", content, "7:exercise:1")).toEqual(first);
    expect(makeVariant("exercise", content, "8:exercise:1")).not.toEqual(first);
  });
  it("trop peu de questions transformées : pas de variante", () => {
    expect(makeVariant("quiz", [sums[0], sums[1], text], "g")).toBeNull();
  });
});

describe("rattrapage", () => {
  it("un seul essai, seulement après un raté, hors limite de tentatives", () => {
    expect(canTryVariant({ passed: false, attempts_history: [{}] })).toBe(true);
    expect(canTryVariant({ passed: false, attempts_history: [{ variant: true }] })).toBe(false);
    expect(canTryVariant({ passed: true, attempts_history: [] })).toBe(false);
    expect(countedAttempts([{}, { variant: true }])).toBe(1);
  });

  it("l'identifiant de la variante garde sa copie et ses verdicts à part", () => {
    expect(parseVariantId(variantId(12))).toEqual({ id: "12", variant: true });
    expect(parseVariantId(12)).toEqual({ id: "12", variant: false });
    expect(pointsByBlock("quiz", [{ id: "a", points: 3 }, { id: "b" }]).max).toBe(4);
  });
});
