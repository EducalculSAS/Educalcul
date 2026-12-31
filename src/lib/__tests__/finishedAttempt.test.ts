import { describe, expect, it, vi } from "vitest";

const calls: unknown[][] = [];
let updated: { id: number }[] = [];
const chain = {
  update: (v: unknown) => (calls.push(["update", v]), chain),
  eq: () => chain,
  neq: (c: string, v: string) => (calls.push(["neq", c, v]), chain),
  select: async () => ({ data: updated, error: null }),
  upsert: async (_v: unknown, o: unknown) => (calls.push(["upsert", o]), { error: null }),
};
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: () => chain } }));

const { saveAttemptProgress } = await import("@/lib/attemptProgress");
const { uniqueEvents } = await import("@/lib/calendarServer");

describe("copie d'un essai terminé", () => {
  it("n'est jamais réécrite : la mise à jour l'écarte et l'ajout ignore le doublon", async () => {
    updated = [];
    await saveAttemptProgress("quiz", 1, "2", {});
    expect(calls).toContainEqual(["neq", "status", "completed"]);
    expect(calls).toContainEqual(["upsert", { onConflict: "user_id,quiz_id", ignoreDuplicates: true }]);
  });
});

describe("événements globaux", () => {
  it("n'affiche qu'une fois des vacances saisies deux fois", () => {
    const e = { title: "Vacances de Noël", start_date: "2026-12-19", end_date: "2027-01-03" };
    expect(uniqueEvents([e, { ...e, title: "vacances de noël " }, { ...e, start_date: "2027-12-18" }])).toHaveLength(2);
  });
});
