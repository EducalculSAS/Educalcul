import { beforeEach, describe, expect, it, vi } from "vitest";

/* Espace parent : règles corrigées avant l'ouverture. */

const state = vi.hoisted(() => ({ authError: null as unknown, updates: [] as Record<string, unknown>[] }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/apiAuth", () => ({ requireRole: vi.fn(async () => ({ id: 1, authId: "auth-parent", role: "parent" })), isFullAdmin: () => false }));
vi.mock("@/lib/emailVerification", () => ({ unverifiedParentResponse: vi.fn(async () => null) }));
vi.mock("@/lib/rateLimitAdvanced", () => ({
  rateLimitWithBackoff: vi.fn(async () => ({ allowed: true })),
  RATE_LIMITS: { "child-account:mutate": { maxAttempts: 10, windowMs: 60_000 } },
}));
vi.mock("@/lib/supabaseClient", () => {
  const builder: Record<string, unknown> = {};
  builder.select = () => builder;
  builder.eq = () => builder;
  builder.single = async () => ({ data: { id: 2, auth_id: "auth-child", child_username: "lea", email: "ancienne@exemple.fr" } });
  builder.update = (patch: Record<string, unknown>) => {
    state.updates.push(patch);
    return { eq: async () => ({ error: null }) };
  };
  return { supabaseAdmin: { from: () => builder, auth: { admin: { updateUserById: vi.fn(async () => ({ error: state.authError })) } } } };
});

import { POST } from "@/app/api/update-child-auth/route";
import { observation, type Bulletin } from "@/lib/bulletin";
import { buildSupportSystemPrompt } from "@/lib/supportChatPrompt";

const post = (body: object) => POST(new Request("http://x", { method: "POST", body: JSON.stringify({ childId: 2, ...body }) }));

describe("e-mail d'un enfant", () => {
  beforeEach(() => { state.authError = null; state.updates = []; });

  it("la fiche suit la connexion", async () => {
    expect((await post({ newEmail: "nouvelle@exemple.fr" })).status).toBe(200);
    expect(state.updates).toEqual([{ email: "nouvelle@exemple.fr" }]);
    state.updates = [];
    await post({ removeEmail: true });
    expect(state.updates).toEqual([{ email: null }]);
  });

  it("une adresse refusée par la connexion n'est pas écrite sur la fiche", async () => {
    state.authError = { message: "A user with this email address has already been registered" };
    expect((await post({ newEmail: "prise@exemple.fr" })).ok).toBe(false);
    expect(state.updates).toEqual([]);
  });
});

describe("messages au parent", () => {
  it("le bulletin ne dit pas « régulier » après deux semaines sans rien", () => {
    const weeks = [3, 3, 3, 3, 3, 3, 0, 0].map((activities, i) => ({ label: String(i), activities, avgScore: null }));
    const text = observation("Léa", { weeks, chapters: [], kpis: { activities: 18, activeDays: 9, streak: 0 }, review: { inBook: 0, mastered: 0 } } as unknown as Omit<Bulletin, "comment">);
    expect(text).toContain("Aucune activité ces deux dernières semaines");
    expect(text).not.toContain("régulier");
  });

  it("Calia vouvoie le parent dans son message type", () => {
    expect(buildSupportSystemPrompt("parent", 5)).toContain("Cliquez sur le bouton");
    expect(buildSupportSystemPrompt("child", 5)).toContain("Clique sur le bouton");
  });
});
