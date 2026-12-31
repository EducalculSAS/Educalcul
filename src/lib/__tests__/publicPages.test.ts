import { describe, expect, it } from "vitest";
import { demoOutcome } from "@/lib/caliaDemo";
import { contactContent, SUBJECTS } from "@/lib/contactSubjects";
import { faqSchema, FAQ_DATA } from "@/lib/faqData";
import { PROGRAMMES_NATIONAUX } from "@/lib/programmes-nationaux";
import { programmeLinks } from "@/lib/programmePdfLinks";
import { SCHOOL_LEVELS } from "@/lib/constants";
import { validateName } from "@/lib/validation";
import { formatEuros } from "@/lib/seo/pricing";

describe("pages publiques", () => {
  it("contact : « Autre » précisé reste un sujet accepté par le serveur", () => {
    const c = contactContent("Autre", " Presse ", "Bonjour à tous");
    expect(SUBJECTS).toContain(c.subject);
    expect(c.message).toBe("Précision du sujet : Presse\n\nBonjour à tous");
    expect(contactContent("Problème technique", "x", "a").message).toBe("a");
  });
  it("noms : apostrophe d'iPhone, œ et point acceptés", () => {
    for (const n of ["D’Angelo", "Lœtitia", "J.-B."]) expect(validateName(n)).toBe(n);
    expect(validateName("Jean<b>")).toBeNull();
  });
  it("démo Calia : limite et IA occupée affichées", () => {
    expect(demoOutcome(403, {})).toEqual({ reply: null, limitReached: true });
    expect(demoOutcome(429, {})).toEqual({ reply: null, limitReached: true });
    expect(demoOutcome(503, { error: "Calia est occupée" }).reply).toBe("Calia est occupée");
  });
  it("FAQ : les données structurées reprennent la page", () => {
    const list = faqSchema().mainEntity;
    expect(list.length).toBe(FAQ_DATA.flatMap((s) => s.items).length);
    for (const q of list) expect(q.acceptedAnswer.text).not.toContain("[object");
  });
  it("programmes : un par niveau, sans formule brute ni notion hors programme", () => {
    expect(PROGRAMMES_NATIONAUX.map((p) => p.level).sort()).toEqual(SCHOOL_LEVELS.map((l) => l.value).sort());
    expect(JSON.stringify(PROGRAMMES_NATIONAUX)).not.toMatch(/[\\$]|séries entières|loi normale|Systèmes d'équations/i);
  });
  it("programmes : le PDF déposé par l'admin passe avant Éduscol", () => {
    expect(programmeLinks("cp", { file_url: "x.pdf" })).toEqual([{ label: "Programme officiel (PDF)", url: "x.pdf" }]);
    expect(programmeLinks("cp")[0].url).toContain("eduscol");
  });
  it("prix au format français", () => {
    expect([formatEuros(79), formatEuros(7.9)]).toEqual(["79", "7,90"]);
  });
});
