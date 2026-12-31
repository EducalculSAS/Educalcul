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
import { attemptEntry, isNoted } from "@/lib/attemptNote";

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
  });
});
