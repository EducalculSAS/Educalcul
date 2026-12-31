import { describe, expect, it, vi } from "vitest";

const prefs = vi.hoisted(() => ({ quiet: true }));
vi.mock("@/lib/studentStats", () => ({ getChildPrefs: async () => ({}), isQuietNow: () => prefs.quiet }));

import { personNameError, usernameError } from "@/lib/personName";
import { quietResponse } from "@/lib/quietGuard";

describe("prénom, nom et pseudo", () => {
  it("refuse le vide, les insultes et les coordonnées", () => {
    for (const name of [" ", "connard", "0612345678", "a".repeat(101)]) expect(personNameError(name)).not.toBeNull();
    expect(personNameError("", { optional: true })).toBeNull();
    expect(personNameError("Marie-Lou")).toBeNull();
    expect(usernameError("connard")).not.toBeNull();
    expect(usernameError("leo_12")).toBeNull();
  });
});

describe("plage de repos côté serveur", () => {
  it("refuse l'élève, pas le parent ni hors plage", async () => {
    expect((await quietResponse({ id: 1, role: "child" }))?.status).toBe(403);
    expect(await quietResponse({ id: 1, role: "parent" })).toBeNull();
    prefs.quiet = false;
    expect(await quietResponse({ id: 1, role: "child" })).toBeNull();
  });
});
