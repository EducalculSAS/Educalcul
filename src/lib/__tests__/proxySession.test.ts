import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({ role: "admin", requires2FA: true, twoFactorId: 1 as number | null, ipOk: true }));
vi.mock("@/lib/proxyChecks", () => ({
  getRole: async () => ({ id: 1, role: state.role, requires2FA: state.requires2FA }),
  twoFactorUserId: async () => state.twoFactorId,
  isIpAllowed: async () => state.ipOk,
}));
vi.mock("@/lib/sessionExpiry", () => ({ expireIfIdle: async () => false }));

import { dashboardFor } from "@/lib/proxySession";

const req = new NextRequest("https://educalcul.com/");

describe("dashboardFor", () => {
  it("renvoie au tableau de bord seulement avec une session complète", async () => {
    expect(await dashboardFor(req, null)).toBeNull();
    expect(await dashboardFor(req, "a")).toBe("/admin/dashboard");
    state.ipOk = false;
    expect(await dashboardFor(req, "a")).toBeNull();
    state.twoFactorId = null;
    state.role = "parent";
    expect(await dashboardFor(req, "a")).toBeNull();
    state.requires2FA = false;
    expect(await dashboardFor(req, "a")).toBe("/parent/dashboard");
  });
});
