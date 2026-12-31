import { describe, it, expect } from "vitest";
import { isBanned } from "@/lib/accountBan";
import { authErrorText } from "@/lib/authErrors";
import { signupNameError } from "@/lib/personName";
import { sanitizeErrorMessage } from "@/lib/safeError";

describe("suspension", () => {
  const past = new Date(Date.now() - 1000).toISOString();
  const future = new Date(Date.now() + 60_000).toISOString();
  it("ne bloque plus une fois la date passée", () => {
    expect(isBanned({ status: "inactive", ban_reason: "x", ban_until: past })).toBe(false);
    expect(isBanned({ status: "inactive", ban_reason: "x", ban_until: future })).toBe(true);
    expect(isBanned({ status: "inactive", ban_reason: "x", ban_until: null })).toBe(true);
    expect(isBanned({ status: "active" })).toBe(false);
  });
});

describe("messages d'erreur à l'écran", () => {
  it("traduit les erreurs de Supabase et garde les messages français du site", () => {
    expect(authErrorText({ code: "same_password", __isAuthError: true }, "x")).toMatch(/différent/);
    expect(authErrorText({ code: "inconnu", message: "Something broke", __isAuthError: true }, "Échec.")).toBe("Échec.");
    expect(authErrorText(new Error("Session invalide."), "x")).toBe("Session invalide.");
    expect(sanitizeErrorMessage("boom")).toBe("L'opération a échoué. Réessayez.");
  });
});

describe("nom à l'inscription", () => {
  it("accepte l'apostrophe d'iPhone et « œ », refuse les chiffres", () => {
    expect(signupNameError("D’Angelo")).toBeNull();
    expect(signupNameError("Lebœuf")).toBeNull();
    expect(signupNameError("R2D2")).not.toBeNull();
  });
});
