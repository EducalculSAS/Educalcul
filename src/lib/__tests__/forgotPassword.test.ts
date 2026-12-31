import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";

const db = new FakeDb();
const sent: { toEmail: string; subject: string; textPart: string; htmlPart: string }[] = [];
let mailOk = true;
let rateAllowed = true;
let knownId: string | null = "auth-1";
const LINK = "/auth/update-password?token_hash=abc123";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({
  supabaseAdmin: {
    from: (t: string) => db.from(t),
    rpc: async () => ({ data: knownId, error: null }),
    auth: { admin: {
      getUserById: async (id: string) => ({ data: { user: { email: id === "auth-kid" ? "lea@educalcul.user" : "paul@example.com", user_metadata: {} } }, error: null }),
      generateLink: async () => ({ data: { properties: { hashed_token: "abc123" } }, error: null }),
    } },
  },
}));
vi.mock("@/lib/mailer", () => ({ sendEmail: async (m: (typeof sent)[number]) => { if (!mailOk) return { success: false, error: "smtp down" }; sent.push(m); return { success: true }; } }));
vi.mock("@/lib/rateLimitAdvanced", () => ({
  rateLimitWithBackoff: async () => ({ allowed: rateAllowed }),
  RATE_LIMITS: { "auth:forgot-password": { maxAttempts: 3, windowMs: 60000 } },
}));

const call = async (body: unknown) => {
  const { POST } = await import("@/app/api/auth/forgot-password/route");
  return POST(new Request("http://localhost/api/auth/forgot-password", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", "x-forwarded-for": "1.2.3.4" } }));
};

const kid = (email: string | null) => db.rows("users").push({ id: 2, auth_id: "auth-kid", role: "child", parent_id: 1, child_username: "lea", first_name: "Léa", email });
const asked = async (value: string) => {
  const res = await call({ email: value });
  await new Promise((r) => setTimeout(r, 20)); // le pseudo est traité après la réponse
  return res.json();
};

beforeEach(() => {
  db.tables = {}; sent.length = 0; mailOk = true; rateAllowed = true; knownId = "auth-1";
  db.rows("users").push({ id: 1, auth_id: "auth-1", first_name: "Paul", email: "paul@example.com" });
});

describe("mot de passe oublié", () => {
  it("compte connu : e-mail avec notre lien à jeton (pas le lien « implicite » de Supabase), valable 1 h", async () => {
    const res = await call({ email: "  Paul@Example.com " });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].toEmail).toBe("paul@example.com");
    expect(sent[0].textPart).toContain(LINK);
    expect(sent[0].htmlPart).toContain("token_hash=abc123");
    expect(sent[0].textPart).toContain("1h");
  });
  it("compte inconnu : même réponse, aucun e-mail (on ne révèle rien)", async () => {
    knownId = null;
    const res = await call({ email: "inconnu@example.com" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(sent).toHaveLength(0);
  });
  it("pseudo d'un élève sans e-mail : le parent reçoit le lien du compte de l'enfant, et l'e-mail le dit", async () => {
    kid(null);
    expect(await asked("lea")).toEqual({ success: true });
    expect(sent[0].toEmail).toBe("paul@example.com");
    expect(sent[0].textPart).toContain("votre enfant Léa (pseudo : lea)");
    expect(sent[0].textPart).toContain(`${LINK}&compte=enfant`);
  });
  it("pseudo d'un élève avec e-mail : le lien arrive chez lui", async () => {
    kid("lea@example.com");
    await asked("lea");
    expect(sent[0].toEmail).toBe("lea@example.com");
    expect(sent[0].textPart).not.toContain("compte=enfant");
  });
  it("pseudo inconnu ou envoi impossible : même réponse", async () => {
    expect(await asked("personne")).toEqual({ success: true });
    expect(sent).toHaveLength(0);
    kid(null); mailOk = false;
    expect(await asked("lea")).toEqual({ success: true });
  });
  it("trop de demandes : même réponse, aucun nouvel e-mail", async () => {
    rateAllowed = false;
    const res = await call({ email: "paul@example.com" });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(0);
  });
  it("e-mail manquant ou invalide : 400", async () => {
    expect((await call({})).status).toBe(400);
    expect((await call({ email: 42 })).status).toBe(400);
  });
  it("envoi impossible : erreur 500 claire, pas de faux succès", async () => {
    mailOk = false;
    const res = await call({ email: "paul@example.com" });
    expect(res.status).toBe(500);
  });
});
