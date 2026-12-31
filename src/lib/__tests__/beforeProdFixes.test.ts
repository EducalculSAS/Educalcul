import { beforeEach, describe, expect, it, vi } from "vitest";

/** Base factice : chaque requête rend `db.rows[table]`, les appels sont notés. */
const db = vi.hoisted(() => ({ rows: {} as Record<string, unknown>, queue: [] as unknown[], calls: [] as [string, string, unknown[]][] }));
const refund = vi.hoisted(() => vi.fn());
const srs = vi.hoisted(() => ({ state: { items: {}, reviewDays: {} as Record<string, number>, mastered: 0 } }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const chain: unknown = new Proxy({}, {
        get: (_, op: string) =>
          op === "then"
            ? (resolve: (v: unknown) => void) => resolve({ data: db.queue.length ? db.queue.shift() : (db.rows[table] ?? null), error: null })
            : (...args: unknown[]) => (db.calls.push([table, op, args]), chain),
      });
      return chain;
    },
  },
}));
vi.mock("@/lib/access/quota", () => ({ refundDaily: refund }));
vi.mock("@/lib/access/content", () => ({ getContentAccess: async () => ({ unrestricted: true, rules: { reviews_per_day: 5 } }) }));
vi.mock("@/lib/srs", () => ({ getSrs: async () => srs.state, dueItems: vi.fn(), deleteSrsItems: vi.fn(), srsKey: vi.fn() }));

import { recordFirstGrades } from "@/lib/gradedAnswers";
import { runGradePromotion } from "@/lib/gradePromotionRun";
import { tryDeterministicMathCheck, tryLenientMathCheck } from "@/lib/mathAnswerCheck";
import { abandonSession } from "@/lib/minigames/oncePerDay";
import { parisDay } from "@/lib/parisDate";
import { buildReviewSession } from "@/lib/reviewSession";

beforeEach(() => {
  db.rows = {};
  db.calls = [];
  refund.mockClear();
});

describe("corrections avant mise en production", () => {
  it.each([["11/2", "1 1/2"], ["1,2", "(1,2)"]])("le calcul ne valide pas %s contre %s", (expected, student) => {
    expect(tryDeterministicMathCheck(expected, student).isCorrect).not.toBe(true);
    expect(tryLenientMathCheck(expected, student).isCorrect).not.toBe(true);
  });

  it("garde les parenthèses d'un nombre négatif et les milliers espacés", () => {
    expect(tryDeterministicMathCheck("-3", "(-3)").isCorrect).toBe(true);
    expect(tryDeterministicMathCheck("1000", "1 000").isCorrect).toBe(true);
  });

  it("le jour change à minuit de Paris", () => {
    expect(parisDay("2026-07-01T22:30:00Z")).toBe("2026-07-02");
  });

  it("question à choix : le premier verdict reste", async () => {
    db.rows.graded_answers = [{ block_id: "q1", score: 0, max_score: 2, is_correct: false }];
    const kept = await recordFirstGrades(1, "quiz", 9, [{ blockId: "q1", score: 2, maxScore: 2, isCorrect: true }]);
    expect(kept.get("q1")?.isCorrect).toBe(false);
    expect(db.calls.find(([, op]) => op === "upsert")?.[2][1]).toMatchObject({ ignoreDuplicates: true });
  });

  it("abandonner une partie rend le quota du jour", async () => {
    const row = { game_type: "suites", status: "in_progress", created_at: new Date().toISOString() };
    db.queue = [row, [row], []]; // la partie lue, les lignes supprimées, aucune partie terminée
    await abandonSession(1, "s");
    expect(refund).toHaveBeenCalledWith("minigame", 1);
  });

  it("révisions : quota atteint quand les questions sont corrigées, pas au rechargement", async () => {
    srs.state.reviewDays = { [parisDay()]: 5 };
    expect(await buildReviewSession({ id: 1, authId: "a" }, "6eme")).toBeNull();
  });

  it("pas de second passage de classe la même année", async () => {
    db.rows.grade_promotion_runs = { id: 1 };
    await expect(runGradePromotion()).rejects.toThrow("déjà été lancé");
    expect(db.calls.some(([, op]) => op === "insert")).toBe(false);
  });
});
