import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";

const db = new FakeDb();
const auth = vi.hoisted(() => ({ user: {} as Record<string, unknown>, updates: [] as unknown[] }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t), auth: { admin: {
  getUserById: async () => ({ data: { user: auth.user } }),
  updateUserById: async (_id: string, u: unknown) => { auth.updates.push(u); return { error: null }; },
} } } }));
vi.mock("@/lib/mailer", () => ({ sendEmail: async () => ({ success: true }) }));

import { confirmEmail, settleProvenEmail, UNPROVEN_ACCOUNT } from "@/lib/emailVerification";

const verified = () => !!db.rows("users")[0].email_verified_at;

beforeEach(() => {
  db.tables = {}; auth.updates.length = 0;
  db.rows("users").push({ id: 1, email_verified_at: null });
});

describe("preuve de l'adresse e-mail", () => {
  it("un nouveau compte par mot de passe n'est pas confirmé d'office", () => {
    expect(UNPROVEN_ACCOUNT.email_confirm).toBe(false);
  });
  it("lien cliqué : le compte est confirmé et l'adresse notée", async () => {
    expect(await confirmEmail(1, "a")).toBe(true);
    expect(auth.updates).toEqual([{ email_confirm: true }]);
    expect(verified()).toBe(true);
  });
  it("ancien compte « confirmé » sans preuve : reste à vérifier", async () => {
    auth.user = { email_confirmed_at: "2026-01-01", app_metadata: {} };
    expect(await settleProvenEmail(1, "a")).toBe(false);
    expect(verified()).toBe(false);
  });
  it.each([
    ["mot de passe oublié", { email_confirmed_at: "2026-01-01", app_metadata: { confirm_on_link: true } }],
    ["Google", { app_metadata: { providers: ["email", "google"] } }],
  ])("adresse prouvée par %s : reportée", async (_name, user) => {
    auth.user = user;
    expect(await settleProvenEmail(1, "a")).toBe(true);
    expect(verified()).toBe(true);
  });
});
