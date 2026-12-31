/**
 * Variante d'un exercice ou d'un quiz pour le rattrapage : les mêmes questions avec d'autres nombres, calculées à la
 * volée et sans IA. Une question n'est gardée que si le moteur retrouve d'abord sa réponse enregistrée, puis la
 * retrouve encore après le changement. La même graine redonne la même variante (le serveur corrige ainsi).
 */
import { drawMapping, seeded } from "./mutate";
import { numericQuestion } from "./numericQuestion";
import { relationList, trueFalseQuestion } from "./relationQuestion";
import { matchingQuestion, orderingQuestion, thresholdQuestion } from "./listQuestion";
import { fractionQuestion } from "./fractionQuestion";
import { comparisonChoice, calculationChoice } from "./choiceQuestion";
import type { Question, Recognized } from "./types";

const TRIES = 600;

export function recognize(q: Question): Recognized | null {
  if (q.group_intro) return null;
  try {
    switch (q.type) {
      case "text_input": return numericQuestion(q) ?? fractionQuestion(q);
      case "number_line_point":
      case "fill_in_the_blank": return numericQuestion(q);
      case "single_choice":
      case "multiple_choice":
      case "qcm": return relationList(q) ?? numericQuestion(q) ?? fractionQuestion(q) ?? comparisonChoice(q) ?? calculationChoice(q);
      case "true_false": return trueFalseQuestion(q);
      case "matching": return matchingQuestion(q);
      case "ordering": return orderingQuestion(q);
      case "categorize": return relationList(q) ?? thresholdQuestion(q);
      default: return null;
    }
  } catch {
    return null;
  }
}

export function varyQuestion(q: Question, seed: string): Question | null {
  const found = recognize(q);
  if (!found) return null;
  const random = seeded(seed);
  for (let i = 0; i < TRIES; i++) {
    try {
      const map = drawMapping(found.literals, found.keep, random);
      const next = map && found.make(map, random);
      // Contre-preuve : la nouvelle question doit être reconnue et prouvée à son tour.
      if (next && recognize(next)) {
        delete next.hints;
        return next;
      }
    } catch {
      // Division par zéro, écriture impossible : autre tirage.
    }
  }
  return null;
}

/** Assez de questions pour que la réussite prouve quelque chose : la moitié, et trois au moins (ou toutes s'il y en a moins). */
export const enough = (done: number, total: number) => done > 0 && done >= Math.max(Math.min(3, total), Math.ceil(total / 2));

interface Page { blocks?: Question[] }
const NOT_QUESTIONS = ["text", "image", "figure", "media"];

/** Contenu au format de `content_json`, réduit aux questions transformées ; null si elles sont trop peu. */
export function makeVariant(kind: "exercise" | "quiz", content: unknown, seed: string): { content: unknown[]; done: number; total: number } | null {
  if (!Array.isArray(content)) return null;
  let done = 0;
  let total = 0;
  const vary = (q: Question): Question[] => {
    if (NOT_QUESTIONS.includes(q.type ?? "")) return [];
    total++;
    const next = varyQuestion(q, `${seed}:${q.id}`);
    if (!next) return [];
    done++;
    return [next];
  };
  const out = kind === "quiz"
    ? (content as Question[]).flatMap(vary)
    : (content as Page[]).map((p) => ({ ...p, blocks: (p?.blocks ?? []).flatMap(vary) })).filter((p) => p.blocks.length);
  return enough(done, total) ? { content: out, done, total } : null;
}
