import { beforeEach, describe, expect, it, vi } from "vitest";

// Client Supabase simulé : enregistre chaque appel de la chaîne (table, méthodes, arguments).
const calls: Array<[string, ...unknown[]]> = [];
let staleRows: Array<{ id: number; attempts: number }> = [];
let candidate: { id: number } | null = null;

function chain(table: string) {
  const c: Record<string, unknown> = {};
  const rec = (name: string) => (...args: unknown[]) => { calls.push([`${table}.${name}`, ...args]); return c; };
  for (const m of ["select", "eq", "neq", "lt", "or", "order", "limit", "update"]) c[m] = rec(m);
  c.maybeSingle = () => { calls.push([`${table}.maybeSingle`]); return Promise.resolve({ data: calls.some((x) => x[0] === `${table}.update`) ? { id: 7, status: "running" } : candidate }); };
  c.then = (res: (v: unknown) => unknown) => Promise.resolve({ data: staleRows }).then(res);
  return c;
}

vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => chain(t) } }));

import { claimNext, markAttemptFailed, recoverStale, type CronQueue } from "@/lib/cronQueue";

const queue: CronQueue = { table: "t", maxAttempts: 2, staleMinutes: 8, staleMessage: "bloqué", logTag: "x", selfUrl: "https://x/y" };

beforeEach(() => { calls.length = 0; staleRows = []; candidate = null; });

describe("file cron partagée", () => {
  it("recoverStale : remet en pending puis en failed après maxAttempts", async () => {
    staleRows = [{ id: 1, attempts: 0 }, { id: 2, attempts: 1 }];
    await recoverStale(queue);
    const updates = calls.filter((c) => c[0] === "t.update").map((c) => c[1] as Record<string, unknown>);
    expect(updates.map((u) => [u.status, u.attempts, u.last_error])).toEqual([["pending", 1, "bloqué"], ["failed", 2, "bloqué"]]);
    expect(calls).toContainEqual(["t.eq", "status", "running"]);
  });

  it("claimNext : file vide → null, sans prise", async () => {
    expect(await claimNext(queue)).toBeNull();
    expect(calls).toContainEqual(["t.or", "status.eq.pending,and(status.eq.failed,attempts.lt.2)"]);
    expect(calls).toContainEqual(["t.order", "id", { ascending: true }]);
    expect(calls.filter((c) => c[0] === "t.update")).toEqual([]);
  });

  it("claimNext : prend l'élément de façon atomique (neq running)", async () => {
    candidate = { id: 7 };
    expect(await claimNext(queue)).toEqual({ id: 7, status: "running" });
    expect(calls).toContainEqual(["t.neq", "status", "running"]);
  });

  it("markAttemptFailed : pending tant qu'il reste des essais, puis failed", async () => {
    await markAttemptFailed(queue, { id: 3, attempts: 0 }, new Error("boum"));
    await markAttemptFailed(queue, { id: 3, attempts: 1 }, "texte");
    const updates = calls.filter((c) => c[0] === "t.update").map((c) => c[1] as Record<string, unknown>);
    expect(updates.map((u) => [u.status, u.attempts, u.last_error])).toEqual([["pending", 1, "boum"], ["failed", 2, "texte"]]);
  });
});
