import { beforeEach, describe, expect, it, vi } from "vitest";

const rateLimit = vi.hoisted(() => vi.fn());
const account = vi.hoisted(() => vi.fn());
const sessions = vi.hoisted(() => ({ rows: [] as { game_type: string; created_at: string }[] }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/rateLimitAdvanced", () => ({ rateLimitWithBackoff: rateLimit }));
vi.mock("@/lib/access/account", () => ({ getAccount: account }));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: () => ({ select: () => ({ eq: () => ({ gte: async () => ({ data: sessions.rows }) }) }) }) } }));

import { checkMinigames, consumeCalia, consumeDaily } from "@/lib/access/quota";
import { FREE_RULES } from "@/lib/access/rules";

beforeEach(() => {
  rateLimit.mockReset().mockResolvedValue({ allowed: true });
  account.mockResolvedValue({ id: 1, rules: FREE_RULES });
  sessions.rows = [];
});

describe("quotas du jour", () => {
  it("illimité et aucun ne comptent rien", async () => {
    expect(await consumeDaily("calia", 1, -1)).toBe(true);
    expect(await consumeDaily("calia", 1, 0)).toBe(false);
    expect(rateLimit).not.toHaveBeenCalled();
  });

  it("Calia gratuite : 5 questions par jour", async () => {
    await consumeCalia("a");
    expect(rateLimit.mock.calls[0].slice(0, 2)).toEqual([expect.stringMatching(/^quota:calia:1:\d{4}-\d{2}-\d{2}$/), 5]);
    rateLimit.mockResolvedValue({ allowed: false });
    expect((await consumeCalia("a")).reason).toContain("5 messages");
  });

  it("mini-jeux : relancer le même jeu ne coûte rien, un autre est refusé", async () => {
    sessions.rows = [{ game_type: "mathador", created_at: new Date().toISOString() }];
    expect((await checkMinigames("a", "mathador")).allowed).toBe(true);
    expect((await checkMinigames("a", "suites")).allowed).toBe(false);
    expect(rateLimit).not.toHaveBeenCalled();
  });
});
