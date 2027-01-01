import { beforeEach, describe, expect, it, vi } from "vitest";

/** Table graded_answers en mémoire, avec les seules opérations utilisées. */
const table = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[] }));
vi.mock("@/lib/supabaseClient", () => {
  const query = (run: (match: (r: Record<string, unknown>) => boolean) => unknown[]) => {
    const filters: ((r: Record<string, unknown>) => boolean)[] = [];
    const q = {
      eq: (c: string, v: unknown) => (filters.push((r) => r[c] === v), q),
      lt: (c: string, v: number) => (filters.push((r) => Number(r[c]) < v), q),
      in: (c: string, v: unknown[]) => (filters.push((r) => v.includes(r[c])), q),
      select: () => q,
      then: (resolve: (v: unknown) => void) => resolve({ data: run((r) => filters.every((f) => f(r))), error: null }),
    };
    return q;
  };
  return {
    supabaseAdmin: {
      from: () => ({
        select: () => query((match) => table.rows.filter(match)),
        delete: () => query((match) => ((table.rows = table.rows.filter((r) => !match(r))), [])),
        upsert: (list: Record<string, unknown>[]) => query(() => {
          const added = list.filter((n) => !table.rows.some((r) => r.block_id === n.block_id));
          table.rows.push(...added);
          return added;
        }),
      }),
    },
  };
});

import { recordFirstGrades, type GradedRow } from "@/lib/gradedAnswers";
import { attemptEntry, attemptNotice, isNoted, isRecovered } from "@/lib/attemptNote";
import { pickRecovered, pickSimilar, type RecoveryItem } from "@/lib/recovery";
import { attemptOrder } from "@/lib/seededShuffle";

const grade = async (isCorrect: boolean, more: Partial<GradedRow> = {}) =>
  (await recordFirstGrades(1, "exercise", 9, [{ blockId: "q", score: isCorrect ? 2 : 0, maxScore: 2, isCorrect, ...more }])).get("q")!;

beforeEach(() => {
  table.rows = [];
});

describe("note figée une fois la correction montrée", () => {
  it("une réponse renvoyée après la correction ne change pas la note", async () => {
    await grade(false);
    expect(await grade(true)).toMatchObject({ score: 0, isCorrect: false });
    expect(await grade(true, { retry: true })).toMatchObject({ score: 0, isCorrect: false });
  });

  it("« Vérifier » laisse un second essai, et un seul", async () => {
    expect(await grade(false, { retry: true })).toMatchObject({ score: 0, provisional: true });
    expect(await grade(true, { retry: true })).toMatchObject({ score: 2, provisional: false });

    table.rows = [];
    await grade(false, { retry: true });
    expect(await grade(false, { retry: true })).toMatchObject({ provisional: false });
    expect(await grade(true, { retry: true })).toMatchObject({ score: 0 });
  });

  it("une panne de l'IA (non noté) se rattrape, sans jamais effacer une note", async () => {
    await grade(false, { maxScore: 0 });
    expect(await grade(true)).toMatchObject({ score: 2 });
    expect(await grade(false, { maxScore: 0 })).toMatchObject({ score: 2, maxScore: 2 });
  });

  it("après un essai noté, les suivants sont de l'entraînement sans note", () => {
    const attempt = { score_percent: 100, passed: true };
    expect(isNoted({ score_percent: null, attempts_history: [{ pending: true }] })).toBe(false);
    expect(isNoted({ attempts_history: [{ score_percent: 40 }] })).toBe(true);
    expect(attemptEntry(false, attempt)).toEqual(attempt);
    expect(attemptEntry(true, attempt)).toMatchObject({ score_percent: undefined, passed: undefined, training: true, training_percent: 100 });
    expect(attemptNotice([{ training: true }])).toContain("ta note ne change pas");
    expect(attemptNotice([{ score_percent: 90 }], "Fractions")).toContain("tu as rattrapé « Fractions »");
  });
});

describe("rattrapage par un contenu similaire", () => {
  it("un raté rattrapé le reste après un entraînement", () => {
    expect(isRecovered([{ recovered: true }, {}])).toBe(true);
    expect(isRecovered([{}])).toBe(false);
  });

  const item = (id: string, difficulty_level = "moyen", more: Partial<RecoveryItem> = {}): RecoveryItem => ({ id, title: id, course_id: 7, difficulty_level, ...more });
  const failed = item("raté");

  it("propose un autre contenu du même cours, proche et jamais fait", () => {
    const list = [failed, item("loin", "difficile"), item("ailleurs", "moyen", { course_id: 8 }), item("fait"), item("examen", "moyen", { category: "examen" }), item("voisin", "facile"), item("même palier")];
    expect(pickSimilar(failed, list, new Set(["fait"]))?.id).toBe("même palier");
    expect(pickSimilar(failed, list, new Set(["fait", "même palier"]))?.id).toBe("voisin");
    expect(pickSimilar(failed, list, new Set(["fait", "même palier", "voisin"]))).toBeNull();
    expect(pickSimilar(item("sans cours", "moyen", { course_id: null }), list, new Set())).toBeNull();
  });

  it("une réussite ne rattrape qu'un raté : celui demandé, sinon le plus récent", () => {
    const failures = [item("récent"), item("ancien"), item("loin", "difficile")];
    const passed = item("réussi", "facile");
    expect(pickRecovered(passed, failures)?.id).toBe("récent");
    expect(pickRecovered(passed, failures, "ancien")?.id).toBe("ancien");
    expect(pickRecovered(passed, failures, "loin")?.id).toBe("récent");
    expect(pickRecovered(item("autre", "moyen", { course_id: 8 }), failures)).toBeNull();
  });
});

describe("ordre des choix", () => {
  it("change aux essais suivants, sauf « Aucune de ces réponses »", () => {
    const list = ["a", "b", "c", "d", "e"];
    expect(attemptOrder(list, "q1", 0)).toBe(list);
    expect(attemptOrder(list, "q1", 1)).toEqual(attemptOrder(list, "q1", 1));
    expect(attemptOrder(list, "q1", 1)).not.toEqual(list);
    const fixed = ["1", "2", "Aucune de ces réponses"];
    expect(attemptOrder(fixed, "q1", 2)).toBe(fixed);
  });
});
