import { beforeEach, describe, expect, it, vi } from "vitest";

const inserted = vi.hoisted(() => [] as Record<string, unknown>[]);
const getRules = vi.hoisted(() => vi.fn());
vi.mock("@/lib/access/account", () => ({ getRules }));
vi.mock("@/lib/accountEmail", () => ({ accountEmail: async () => "moi@example.com" }));
vi.mock("@/lib/apiAuth", () => ({ getAuthenticatedUser: async () => ({ authId: "11111111-1111-4111-8111-111111111111", id: 1 }) }));
vi.mock("@/lib/rateLimitAdvanced", () => ({
  rateLimitWithBackoff: async () => ({ allowed: true }),
  RATE_LIMITS: { "support:ticket": { maxAttempts: 5, windowMs: 1000 } },
}));
vi.mock("@/lib/supabaseClient", () => ({
  supabaseAdmin: {
    from: () => ({
      insert: (row: Record<string, unknown>) => {
        inserted.push(row);
        return { select: () => ({ single: async () => ({ data: row, error: null }) }) };
      },
    }),
  },
}));

import { POST } from "@/app/api/support/route";
import { sortActiveTickets } from "@/components/admin/sortSupportTickets";

const send = (extra: Record<string, unknown>) =>
  POST(new Request("http://localhost/api/support", {
    method: "POST",
    body: JSON.stringify({ subject: "Un sujet assez long", message: "Un message de plus de vingt caractères.", ...extra }),
  }));

describe("support : la priorité est décidée par le serveur", () => {
  beforeEach(() => { inserted.length = 0; getRules.mockReset(); });

  it("enregistre l'adresse du compte, pas celle envoyée par le navigateur", async () => {
    getRules.mockResolvedValue({});
    await send({ userEmail: "autre@example.com" });
    expect(inserted[0].user_email).toBe("moi@example.com");
  });

  it("ignore la priorité haute envoyée sans le droit", async () => {
    getRules.mockResolvedValue({ priority_support: false });
    await send({ priority: "high" });
    expect(inserted[0].priority).toBe("normal");
  });

  it("met la demande en priorité haute avec la formule", async () => {
    getRules.mockResolvedValue({ priority_support: true });
    await send({});
    expect(inserted[0].priority).toBe("high");
  });

  it("envoie en priorité normale si la formule est illisible", async () => {
    getRules.mockRejectedValue(new Error("base"));
    expect((await send({})).status).toBe(201);
    expect(inserted[0].priority).toBe("normal");
  });
});

describe("support : ordre de la liste admin", () => {
  it("place d'abord les demandes prioritaires ouvertes", () => {
    const t = (id: number, status: string, priority: string) => ({ id, status, priority, updated_at: `2026-01-0${id}T00:00:00Z` });
    const list = [t(1, "Ouvert", "high"), t(2, "Résolu", "high"), t(3, "Ouvert", "normal"), t(4, "En attente", "normal")];
    expect(sortActiveTickets(list).map((x) => x.id)).toEqual([1, 4, 3, 2]);
  });
});
