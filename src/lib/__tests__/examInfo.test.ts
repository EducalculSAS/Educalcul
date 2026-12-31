import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));
vi.mock("server-only", () => ({}));
const { examInfo } = await import("@/lib/examPlan");

describe("date d'examen proposée", () => {
  it("Terminale : épreuves de spécialité en juin", () => {
    expect(examInfo("terminale-specialite", "2027-01-05").suggestedDate).toBe("2027-06-16");
    expect(examInfo("terminale-specialite", "2027-06-20").suggestedDate).toBe("2028-06-16");
  });
});
