import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";

const db = new FakeDb();
const identity = vi.hoisted(() => ({ value: null as { authId: string; email: string } | null }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t), rpc: () => db.rpc(), auth: { admin: { createUser: async () => ({ data: { user: { id: "new" } }, error: null }) } } } }));
vi.mock("@/lib/apiAuth", () => ({ getAuthenticatedUser: async () => null, getAuthIdentityOnly: async () => identity.value, getClientIp: () => "1" }));
vi.mock("@/lib/background", () => ({ runAfterResponse: () => {} }));
vi.mock("@/lib/emailVerification", () => ({ isProviderVerified: async () => true, startEmailVerification: async () => {}, UNPROVEN_ACCOUNT: {} }));
vi.mock("@/lib/stripe", () => ({ stripe: {} }));

const call = async (route: "auth/create-account" | "create-checkout-session", body: object) => {
  const { POST } = route === "auth/create-account" ? await import("@/app/api/auth/create-account/route") : await import("@/app/api/create-checkout-session/route");
  return POST(new Request(`http://localhost/api/${route}`, { method: "POST", body: JSON.stringify(body) }) as never);
};

const email = { role: "parent", firstName: "Marie", lastName: "Dupont", email: "m@example.test", password: "x", sessionId: "free" };
const google = { ...email, existingAuthId: "g" };
const claimed = "2000-01-01T00:00:00.000Z";

beforeEach(() => {
  db.tables = {};
  identity.value = { authId: "g", email: "m@example.test" };
});

describe("accord CGU, CGV et confidentialité à la création d'un compte parent", () => {
  it.each([["e-mail", email], ["Google", google]])("%s sans accord : refusé, rien créé", async (_name, body) => {
    const res = await call("auth/create-account", body);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("CGU");
    expect(db.rows("users")).toHaveLength(0);
  });

  it.each([["e-mail", email, "new"], ["Google", google, "g"]])("%s avec accord : daté par le serveur", async (_name, body, authId) => {
    expect((await call("auth/create-account", { ...body, cguAcceptedAt: claimed })).status).toBe(200);
    const [row] = db.rows("users");
    expect(row.auth_id).toBe(authId);
    expect(Date.parse(row.cgu_accepted_at as string)).toBeGreaterThan(Date.now() - 60_000);
  });

  it("compte existant : sa date ne change pas", async () => {
    db.rows("users").push({ auth_id: "g", cgu_accepted_at: claimed });
    await call("auth/create-account", { ...google, cguAcceptedAt: new Date().toISOString() });
    expect(db.rows("users")[0].cgu_accepted_at).toBe(claimed);
  });

  it.each([["child", "active"], ["parent", "inactive"]])("compte %s %s : refusé (409), inchangé", async (role, status) => {
    db.rows("users").push({ auth_id: "g", role, status });
    expect((await call("auth/create-account", { ...google, cguAcceptedAt: claimed })).status).toBe(409);
    expect(db.rows("users")).toEqual([{ auth_id: "g", role, status }]);
  });

  it("compte Google : l'adresse vient du jeton", async () => {
    await call("auth/create-account", { ...google, email: "autre@example.test", cguAcceptedAt: claimed });
    expect(db.rows("users")[0].email).toBe("m@example.test");
  });

  it("paiement d'une nouvelle inscription sans accord : refusé", async () => {
    const res = await call("create-checkout-session", { planId: 3, email: "m@example.test", isNewSignup: true });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("CGU");
  });
});
