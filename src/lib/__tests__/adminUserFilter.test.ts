import { describe, expect, it } from "vitest";
import { filterAdminUsers } from "@/lib/adminUserFilter";

const users = [
  { first_name: "Léa", last_name: "Martin", email: "lea@x.fr", role: "child", status: "active" },
  { first_name: "Paul", last_name: "Martin", email: "paul@x.fr", role: "parent", status: "inactive" },
  { first_name: null, last_name: null, email: null, role: "parent", status: "pending" },
];
const names = (f: Partial<{ search: string; role: string; status: string }>) =>
  filterAdminUsers(users, { search: "", role: "all", status: "all", ...f }).map((u) => u.first_name);

describe("filterAdminUsers", () => {
  it("sans filtre, garde tout le monde (comptes sans nom compris)", () => expect(names({})).toHaveLength(3));
  it("statut exact : « en attente » n'est ni actif ni inactif", () => {
    expect(names({ status: "active" })).toEqual(["Léa"]);
    expect(names({ status: "inactive" })).toEqual(["Paul"]);
  });
  it("combine rôle et recherche", () => expect(names({ role: "parent", search: "MARTIN" })).toEqual(["Paul"]));
});
