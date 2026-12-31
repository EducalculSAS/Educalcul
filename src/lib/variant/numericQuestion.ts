/** Questions dont la réponse est un nombre : saisie, choix, droite graduée, trou. */
import { seededShuffle } from "@/lib/seededShuffle";
import { answerOf, type Computation } from "./computation";
import { evaluate, parseExpr, sameScale, sameShape } from "./expr";
import { keyOf, literalsOf, rewrite, type Mapping } from "./literals";
import { add, eq, sign, sub, toNumber, type Rat } from "./rational";
import { recognizeStatement } from "./statements";
import { rewriteHtml } from "./text";
import { stemOf, type Question, type Recognized } from "./types";
import { parseValue } from "./value";

/** Nouvelle réponse et explication, seulement si le calcul garde le même genre et la même taille. */
function recompute(c: Computation, map: Mapping, fraction: boolean) {
  const before = c.steps(new Map());
  const after = c.steps(map);
  const [was, now] = [before.at(-1) as Rat, after.at(-1) as Rat];
  if (!sameShape(before, after) || !sameScale(was, now) || eq(was, now)) return null;
  const explanation = c.explain(map, fraction);
  return explanation ? { was, now, explanation } : null;
}

const optionValue = (option: string): Rat | null => {
  const value = parseValue(option);
  if (value) return value.value;
  const expr = parseExpr(option.replace(/^\$|\$$/g, "").trim());
  try {
    return expr ? evaluate(expr) : null;
  } catch {
    return null;
  }
};

/**
 * Choix : un calcul, ou un piège fait avec les nombres de l'énoncé, change avec eux ; un autre nombre faux garde son
 * écart à la bonne réponse.
 */
function newOptions(q: Question, map: Mapping, was: Rat, now: Rat, inStem: Set<string>): { options: string[]; correct: string | string[] } | null {
  const options = q.options ?? [];
  const correct = new Set((Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map(String));
  const next = options.map((option) => {
    const value = parseValue(option);
    if (!value) return rewrite(option, map);
    if (correct.has(option)) return value.write(now);
    // Une fraction fausse reste une fraction d'allure proche, tant qu'elle reste fausse.
    const rewritten = rewrite(option, map);
    if (option.includes("frac") || literalsOf(option).every((l) => inStem.has(keyOf(l.value)))) {
      const other = optionValue(rewritten);
      if (other && !eq(other, now)) return rewritten;
    }
    const moved = add(now, sub(value.value, was));
    return sign(moved) !== sign(value.value) && sign(value.value) >= 0 ? null : value.write(moved);
  });
  if (next.some((o) => o === null) || new Set(next).size !== next.length) return null;
  const right = next.filter((_, i) => correct.has(options[i])) as string[];
  return { options: next as string[], correct: Array.isArray(q.correctAnswer) ? right : right[0] };
}

export function numericQuestion(q: Question): Recognized | null {
  const key = stemOf(q);
  const stem = q[key] as string;
  const c = recognizeStatement(stem, q.explanation);
  if (!c) return null;
  const was = answerOf(c, new Map());

  // Preuve : avec les nombres d'origine, on retrouve exactement la réponse enregistrée.
  let proven = false;
  if (q.type === "text_input") proven = !!parseValue(q.correctAnswer) && eq(parseValue(q.correctAnswer)!.value, was);
  else if (q.type === "number_line_point") proven = eq(parseValue(q.correctAnswer)?.value ?? add(was, was), was);
  else if (q.type === "fill_in_the_blank") proven = q.blanks?.length === 1 && !!parseValue(q.blanks[0]) && eq(parseValue(q.blanks[0])!.value, was);
  else if (q.type === "single_choice" || q.type === "multiple_choice" || q.type === "qcm") {
    const correct = new Set((Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map(String));
    proven = !!q.options?.length && [...correct].every((a) => q.options!.includes(a)) && q.options.every((option) => {
      const value = optionValue(option);
      return value !== null && eq(value, was) === correct.has(option);
    });
  }
  if (!proven) return null;

  return {
    literals: c.literals,
    keep: c.keep,
    make: (map, random) => {
      const result = recompute(c, map, /frac/.test(JSON.stringify(q.correctAnswer ?? q.blanks ?? "")));
      if (!result) return null;
      const { now, explanation } = result;
      const next: Question = { ...q, [key]: rewriteHtml(stem, map), explanation };
      if (q.type === "text_input") {
        const answer = parseValue(q.correctAnswer)!.write(now);
        return answer === null ? null : { ...next, correctAnswer: answer };
      }
      if (q.type === "fill_in_the_blank") {
        const answer = parseValue(q.blanks![0])!.write(now);
        return answer === null ? null : { ...next, blanks: [answer] };
      }
      if (q.type === "number_line_point") {
        const [min, max, step] = [q.numberLineMin, q.numberLineMax, q.numberLineStep || 1].map(Number);
        const at = toNumber(now);
        const notch = (at - min) / step;
        return at >= min && at <= max && Math.abs(notch - Math.round(notch)) < 1e-9 ? { ...next, correctAnswer: String(at) } : null;
      }
      const choices = newOptions(q, map, result.was, now, new Set(c.literals.map((l) => keyOf(l.value))));
      // Une fraction réponse ne doit pas être recopiée de l'énoncé.
      if (choices && [choices.correct].flat().some((o) => o.includes("frac") && (next[key] as string).includes(o.replace(/\$/g, "")))) return null;
      if (!choices) return null;
      // Réponse attendue sous une forme (« 1,5 puissance 7 ») : l'explication la montre, pas sa valeur développée.
      const form = [choices.correct].flat()[0];
      const power = c.written && !parseValue(form) && form.includes("^") ? `<p>$${c.written(map)} = ${form.replace(/\$/g, "")}$.</p>` : explanation;
      return { ...next, explanation: power, options: seededShuffle(choices.options, String(random())), correctAnswer: choices.correct };
    },
  };
}
