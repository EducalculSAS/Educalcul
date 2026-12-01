import { beforeEach, describe, expect, it, vi } from "vitest";

/* Une parente a vu « Operation failed » en créant le profil de son enfant : l'adresse e-mail saisie existait déjà dans Supabase Auth,
 * dont le message anglais n'était pas reconnu. Ces tests fixent le message affiché, de bout en bout dans la vraie route. */

const authState = vi.hoisted(() => ({ error: null as unknown, usersCalls: 0 }));

vi.mock("@/lib/apiAuth", () => ({ requireRole: vi.fn(async () => ({ id: 1, authId: "auth-parent", role: "parent" })) }));
vi.mock("@/lib/subscriptionGate", () => ({ hasActiveSubscription: vi.fn(async () => true) }));
vi.mock("@/lib/childLimit", () => ({ getChildLimit: vi.fn(async () => ({ max: 1, count: 0, canAdd: true })), childLimitMessage: vi.fn(() => "limite") }));
vi.mock("@/lib/pwnedPassword", () => ({ isPasswordPwned: vi.fn(async () => false), PWNED_MESSAGE: "pwned" }));
vi.mock("@/lib/rateLimitAdvanced", () => ({
  rateLimitWithBackoff: vi.fn(async () => ({ allowed: true })),
  RATE_LIMITS: { "child-account:mutate": { maxAttempts: 10, windowMs: 60_000 } },
}));
vi.mock("@/lib/supabaseClient", () => {
  const table = () => {
    const builder: Record<string, unknown> = {};
    builder.select = () => builder;
    builder.eq = () => builder;
    // 1er appel : le parent a confirmé son e-mail ; 2e : le pseudo est libre.
    builder.maybeSingle = async () => ({ data: authState.usersCalls++ === 0 ? { email_verified_at: "2026-12-01" } : null });
    builder.insert = async () => ({ error: null });
    return builder;
  };
  return {
    supabaseAdmin: {
      from: () => table(),
      auth: { admin: { createUser: vi.fn(async () => ({ data: { user: null }, error: authState.error })), deleteUser: vi.fn(async () => ({})) } },
    },
  };
});

import { isEmailTakenError } from "@/lib/safeError";
import { EMAIL_TAKEN_ON_CREATE_MESSAGE, EMAIL_TAKEN_ON_EDIT_MESSAGE, USERNAME_TAKEN_MESSAGE } from "@/lib/childEmail";
import { AUTH_UNAVAILABLE_MESSAGE, describeAuthError, isAuthApiError } from "@/lib/authErrors";
import { POST } from "@/app/api/create-child/route";

const EMAIL_EXISTS = { code: "email_exists", status: 422, message: "A user with this email address has already been registered" };

const call = (extra: Record<string, unknown>) =>
  POST(
    new Request("http://localhost/api/create-child", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName: "Lina", lastName: "Imenchal", username: "lina-cp", password: "Correct-Horse-9battery", gradeLevel: "cp", ...extra }),
    }),
  );

describe("adresse e-mail déjà utilisée", () => {
  beforeEach(() => {
    authState.error = EMAIL_EXISTS;
    authState.usersCalls = 0;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("reconnaît l'erreur de Supabase Auth, par code comme par message", () => {
    expect(isEmailTakenError(EMAIL_EXISTS)).toBe(true);
    expect(isEmailTakenError({ message: "A user with this email address has already been registered" })).toBe(true);
    expect(isEmailTakenError({ code: "email_exists" })).toBe(true);
    expect(isEmailTakenError(new Error("User already registered"))).toBe(true);
    expect(isEmailTakenError({ code: "weak_password", message: "Password should be at least 6 characters" })).toBe(false);
    expect(isEmailTakenError(null)).toBe(false);
    expect(isEmailTakenError("email_exists")).toBe(false);
  });

  it("dit clairement qu'il faut laisser l'e-mail vide quand une adresse a été saisie (au lieu de « Operation failed »)", async () => {
    const res = await call({ email: "parente@example.com" });
    const body = await res.json();
    expect(res.status).toBe(409);
    expect(body.error).toBe(EMAIL_TAKEN_ON_CREATE_MESSAGE);
    expect(body.error).not.toMatch(/Operation failed/i);
    expect(body.error).toMatch(/laissez le champ e-mail vide/i);
  });

  it("dit que le pseudo est pris quand aucune adresse n'a été saisie", async () => {
    const res = await call({});
    const body = await res.json();
    expect(res.status).toBe(409);
    expect(body.error).toBe(USERNAME_TAKEN_MESSAGE);
  });

  it("traduit chaque autre erreur d'authentification, jamais « Operation failed »", async () => {
    const cases: [Record<string, unknown>, number, RegExp][] = [
      [{ code: "weak_password", status: 422, message: "Password should be at least 6 characters" }, 400, /mot de passe est trop faible/],
      [{ code: "email_address_invalid", status: 400, message: "Email address is invalid" }, 400, /adresse e-mail n'est pas valide/],
      [{ code: "validation_failed", status: 400, message: "Unable to validate email address" }, 400, /informations ne sont pas valides/],
      [{ code: "over_request_rate_limit", status: 429, message: "Too many requests" }, 429, /Trop de tentatives/],
      [{ code: "signup_disabled", status: 422, message: "Signups not allowed" }, 503, /momentanément indisponible/],
      [{ code: "unexpected_failure", status: 500, message: "Database error creating new user" }, 503, /n'a pas pu être enregistré pour le moment/],
      [{ status: 502, message: "Bad gateway" }, 503, /n'a pas pu être enregistré pour le moment/],
      [{ code: "quelque_chose_de_nouveau", status: 400, message: "Something new" }, 400, /n'a pas pu être enregistré pour le moment/],
    ];
    for (const [error, status, message] of cases) {
      authState.error = error;
      authState.usersCalls = 0;
      const res = await call({ email: "parente@example.com" });
      const body = await res.json();
      expect(res.status, JSON.stringify(error)).toBe(status);
      expect(body.error, JSON.stringify(error)).toMatch(message);
      expect(body.error).not.toMatch(/Operation failed|Database error|Password should/i);
    }
  });
});

describe("describeAuthError", () => {
  it("adapte le message à l'action : création (e-mail ou pseudo) ou modification", () => {
    expect(describeAuthError(EMAIL_EXISTS, { context: "create", emailGiven: true }).message).toBe(EMAIL_TAKEN_ON_CREATE_MESSAGE);
    expect(describeAuthError(EMAIL_EXISTS, { context: "create", emailGiven: false }).message).toBe(USERNAME_TAKEN_MESSAGE);
    expect(describeAuthError(EMAIL_EXISTS, { context: "edit" })).toEqual({ message: EMAIL_TAKEN_ON_EDIT_MESSAGE, status: 409 });
    expect(describeAuthError({ code: "user_already_exists" }, { context: "edit" }).status).toBe(409);
    expect(describeAuthError({ code: "same_password" }, { context: "edit" }).message).toMatch(/différent de l'ancien/);
    expect(describeAuthError({ code: "user_not_found" }, { context: "edit" }).status).toBe(404);
  });

  it("une erreur sans rien de reconnaissable donne un message français, jamais le texte technique", () => {
    expect(describeAuthError(new Error("fetch failed"), { context: "create" })).toEqual({ message: AUTH_UNAVAILABLE_MESSAGE, status: 503 });
    expect(describeAuthError(null, { context: "edit" }).message).toBe(AUTH_UNAVAILABLE_MESSAGE);
  });

  it("ne prend pour une erreur d'authentification que celles de Supabase Auth (pas celles de la base de données)", () => {
    expect(isAuthApiError({ __isAuthError: true, code: "weak_password" })).toBe(true);
    expect(isAuthApiError({ code: "23505", message: "duplicate key value violates unique constraint" })).toBe(false);
    expect(isAuthApiError(new Error("boom"))).toBe(false);
    expect(isAuthApiError(null)).toBe(false);
  });
});
