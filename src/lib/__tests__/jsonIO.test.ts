import { describe, expect, it } from "vitest";
import { parseImportedJson } from "@/lib/jsonIO";
import { COURSE_JSON_TEMPLATE, EXERCISE_JSON_TEMPLATE, QUIZ_JSON_TEMPLATE } from "@/lib/jsonTemplates";

const file = (body: string) => `{\n  "_type": "exercise",\n  "_format": "source",\n  "title": "T",\n  "content_json": [\n    { "blocks": [ { "type": "text_input", "content": "${body}" } ] }\n  ]\n}`;

describe("parseImportedJson", () => {
  it("accepte les trois modèles téléchargeables, tels que le navigateur les enregistre", () => {
    for (const template of [COURSE_JSON_TEMPLATE, EXERCISE_JSON_TEMPLATE, QUIZ_JSON_TEMPLATE]) {
      expect(parseImportedJson(JSON.stringify(template, null, 2)).content_json).toBeTruthy();
    }
  });

  it("accepte un fichier qui commence par un BOM", () => {
    expect(parseImportedJson(`﻿${file("Calcule $\\\\frac{1}{2}$.")}`).title).toBe("T");
  });

  it("nomme la ligne et l'antislash non doublé (\\sqrt n'existe pas en JSON)", () => {
    expect(() => parseImportedJson(file("Calcule $\\sqrt{2}$."))).toThrow(/ligne 6[\s\S]*sqrt[\s\S]*doublé|doublé[\s\S]*sqrt/);
  });

  it("refuse un \\frac ou un \\times non doublé au lieu de casser le LaTeX en silence", () => {
    expect(() => parseImportedJson(file("Calcule $\\frac{1}{2}$."))).toThrow(/Antislash non doublé à la ligne 6/);
    expect(() => parseImportedJson(file("$3 \\times 4$"))).toThrow(/Antislash non doublé/);
  });

  it("ne confond pas \\\\frac (bien doublé) avec une erreur", () => {
    expect(() => parseImportedJson(file("$\\\\frac{1}{2} \\\\times 4$ et \\\\right"))).not.toThrow();
  });

  it("laisse passer une vraie tabulation dans un export Educalcul (pas écrit à la main)", () => {
    const exported = JSON.stringify({ _type: "exercise", title: "T", content_json: [{ blocks: [{ content: "a\tbcd" }] }] });
    expect(() => parseImportedJson(exported)).not.toThrow();
  });

  it("dit où est la virgule en trop", () => {
    expect(() => parseImportedJson('{\n  "title": "T",\n  "content_json": [],\n}')).toThrow(/Fichier JSON invalide[\s\S]*virgule/);
  });

  it("refuse un fichier qui n'est pas un objet ou sans content_json", () => {
    expect(() => parseImportedJson("[1, 2]")).toThrow(/objet/);
    expect(() => parseImportedJson('{"title": "T"}')).toThrow(/content_json/);
  });
});
