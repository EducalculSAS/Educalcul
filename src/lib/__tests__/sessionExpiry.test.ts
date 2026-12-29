import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ last: null as string | null, revoked: 0 }));
vi.mock("@/lib/supabaseClient", () => {
  const query = {
    select: () => query, eq: () => query, order: () => query, limit: () => query, delete: () => query,
    maybeSingle: async () => ({ data: db.last && { last_active_at: db.last } }),
  };
  return { supabaseAdmin: { from: () => query, rpc: async () => { db.revoked++; } } };
});

import { expireIfIdle } from "@/lib/sessionExpiry";
import { IDLE_LOGOUT_MS, SERVER_IDLE_MS } from "@/lib/sessionDurations";

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

describe("expireIfIdle", () => {
  beforeEach(() => { db.revoked = 0; });

  it("garde une session récente ou sans signal connu", async () => {
    db.last = ago(IDLE_LOGOUT_MS);
    expect(await expireIfIdle("a", "s")).toBe(false);
    db.last = null;
    expect(await expireIfIdle("a", "s")).toBe(false);
    expect(db.revoked).toBe(0);
  });

  it("révoque une session restée sans signal", async () => {
    db.last = ago(SERVER_IDLE_MS + 1000);
    expect(await expireIfIdle("a", "s", "jeton")).toBe(true);
    expect(db.revoked).toBe(1);
  });
});
