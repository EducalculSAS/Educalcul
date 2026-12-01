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
import { EMAIL_TAKEN_ON_CREATE_MESSAGE, USERNAME_TAKEN_MESSAGE } from "@/lib/childEmail";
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

  it("garde le message générique pour une autre erreur d'authentification", async () => {
    authState.error = { code: "unexpected_failure", message: "Database error creating new user" };
    const res = await call({ email: "parente@example.com" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Operation failed");
  });
});
