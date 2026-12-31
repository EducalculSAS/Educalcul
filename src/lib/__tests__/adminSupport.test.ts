import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));
const { canActOnAuthId, canActOnInternalId } = await import("@/lib/apiAuth");
const { isMenuHidden } = await import("@/lib/adminMenus");

describe("admin « support »", () => {
  it("a les mêmes droits que tout admin sur les comptes des autres", async () => {
    const admin = { authId: "a", id: 1, role: "admin", parent_id: null };
    expect(await canActOnAuthId(admin, "autre")).toBe(true);
    expect(await canActOnInternalId(admin, 2)).toBe(true);
  });
  it("ne perd que les menus techniques", () => {
    for (const path of ["/admin/erreurs", "/admin/scanner", "/admin/feature-flags"]) {
      expect(isMenuHidden("support", path)).toBe(true);
      expect(isMenuHidden("super", path)).toBe(false);
    }
    for (const path of ["/admin/users", "/admin/subscriptions", "/admin/emails"]) expect(isMenuHidden("support", path)).toBe(false);
  });
});
