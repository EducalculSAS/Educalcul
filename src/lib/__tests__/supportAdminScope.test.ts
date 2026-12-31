import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));
const { canActOnAuthId, canActOnInternalId } = await import("@/lib/apiAuth");

const admin = (adminLevel: string) => ({ authId: "a", id: 1, role: "admin", parent_id: null, adminLevel });

describe("admin « support » : pas d'accès aux comptes des autres", () => {
  it("le support n'agit que sur son propre compte, le super sur tous", async () => {
    expect(await canActOnAuthId(admin("support"), "autre")).toBe(false);
    expect(await canActOnInternalId(admin("support"), 2)).toBe(false);
    expect(await canActOnInternalId(admin("support"), 1)).toBe(true);
    expect(await canActOnAuthId(admin("super"), "autre")).toBe(true);
    expect(await canActOnInternalId(admin("super"), 2)).toBe(true);
  });
});
