import { describe, expect, it } from "vitest";
import { fillParentVariables } from "@/lib/emailVariables";

describe("variables des e-mails de l'admin", () => {
  it("remplace toutes les variables annoncées", () => {
    const r = { email: "a@b.fr", first_name: "Marie", last_name: "Dupont" };
    expect(fillParentVariables("{{firstName}} / {{name}} / {{email}}", r)).toBe("Marie / Marie Dupont / a@b.fr");
  });
  it("ne laisse jamais une variable visible sans nom connu", () => {
    expect(fillParentVariables("Bonjour {{name}}", { email: "a@b.fr" })).toBe("Bonjour Utilisateur");
  });
});
