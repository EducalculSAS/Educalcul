import { describe, expect, it } from "vitest";
import { locksSelfOut, sentFields } from "@/lib/adminSelf";

describe("garde-fous de l'admin", () => {
  it("refuse de se bannir ou de se rétrograder", () => {
    expect(locksSelfOut({ status: "inactive" })).toBe(true);
    expect(locksSelfOut({ role: "parent" })).toBe(true);
    expect(locksSelfOut({ role: "admin", status: "active", admin_level: "support" })).toBe(true);
    expect(locksSelfOut({ role: "admin", status: "active" })).toBe(false);
  });
  it("une réinitialisation de mot de passe n'efface pas les autres champs", () => {
    expect(sentFields({ email: undefined, child_age: undefined })).toEqual({});
    expect(sentFields({ child_age: null })).toEqual({ child_age: null });
  });
});
