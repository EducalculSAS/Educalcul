import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));

import { exportAttempt, exportTicket } from "@/lib/dataExportActivity";

describe("export des données", () => {
  it("garde les résultats et les réponses de l'élève, jamais les réponses attendues", () => {
    const out = JSON.stringify(exportAttempt({
      exercises: { title: "Fractions" }, score_percent: 40,
      progress_json: { answers: { q1: "3" }, revealed: { q1: "SECRET" } },
      attempts_history: [{ score_percent: 40, detail: { revealed: "SECRET" } }],
    }, "exercises"));
    expect(out).toContain("Fractions");
    expect(out).toContain('"q1":"3"');
    expect(out).not.toContain("SECRET");
  });

  it("ne donne pas le nom de la personne qui a répondu au support", () => {
    const out = JSON.stringify(exportTicket({ subject: "Aide", ticket_replies: [{ is_admin: true, admin_name: "Agent Dupont", reply_message: "Bonjour" }] }));
    expect(out).toContain("Bonjour");
    expect(out).not.toContain("Dupont");
  });
});
