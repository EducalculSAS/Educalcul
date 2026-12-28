import { describe, expect, it } from "vitest";
import { SCHOOL_LEVELS, SCHOOL_LEVEL_GROUPS, getLevelCycle, getLevelLabel, normalizeLevelValue } from "@/lib/constants";
import { getNextGrade, gradeChoiceTracks, keepsOwnChoice, needsGradeChoice, resolveGradeChoice } from "@/lib/gradePromotion";
import { TERMINALE_TRACKS } from "@/lib/specialties";
import { exerciseCategorySchema } from "@/lib/schemas";

describe("normalisation des niveaux", () => {
  it("ramène les variantes d'écriture à la valeur de référence", () => {
    expect(normalizeLevelValue("3ème")).toBe("3eme");
    expect(normalizeLevelValue(" 6ÈME ")).toBe("6eme");
    expect(normalizeLevelValue("CP")).toBe("cp");
    expect(normalizeLevelValue("Première Générale (spé maths)")).toBe("1ere-generale-maths");
    for (const l of SCHOOL_LEVELS) expect(normalizeLevelValue(l.value)).toBe(l.value);
  });

  it("laisse une valeur inconnue ou absente telle quelle", () => {
    expect(normalizeLevelValue("all")).toBe("all");
    expect(normalizeLevelValue("Niveau Spécial")).toBe("Niveau Spécial");
    expect(normalizeLevelValue("")).toBe("");
    expect(normalizeLevelValue(null)).toBeNull();
    expect(normalizeLevelValue(undefined)).toBeUndefined();
  });
});

describe("terminale sans maths retirée", () => {
  it("n'est plus proposée mais reste lisible", () => {
    expect(SCHOOL_LEVELS.map((l) => l.value)).not.toContain("terminale-generale");
    expect(SCHOOL_LEVEL_GROUPS.flatMap((g) => g.levels)).not.toContain("terminale-generale");
    expect(getLevelLabel("terminale-generale")).toBe("Terminale Générale (sans maths)");
    expect(getLevelCycle("terminale-generale")).toBe("lycee");
  });

  it("n'a plus de passage automatique depuis la Première sans spécialité", () => {
    expect(getNextGrade("1ere-generale")).toBeNull();
    expect(getNextGrade("1ere-generale-maths")).toBe("terminale-generale-maths");
  });
});

describe("catégorie d'exercice", () => {
  it("accepte « examen », les types existants ou rien", () => {
    for (const v of ["examen", "relier", "vrai_faux", null]) expect(exerciseCategorySchema.safeParse(v).success).toBe(true);
    for (const v of ["", "Examen !", 3]) expect(exerciseCategorySchema.safeParse(v).success).toBe(false);
  });
});

describe("passage avec choix de voie", () => {
  it("signale la 2nde et la Première sans spécialité, et elles seules", () => {
    expect(["2nde", "1ere-generale"].every(needsGradeChoice)).toBe(true);
    for (const l of ["3eme", "1ere-generale-maths", "terminale-generale-maths", null]) expect(needsGradeChoice(l)).toBe(false);
  });

  it("propose à un élève de Première les Terminales, maths expertes en option", () => {
    expect(gradeChoiceTracks("1ere-generale")).toBe(TERMINALE_TRACKS);
    expect(TERMINALE_TRACKS.map((t) => t.level)).toEqual(["terminale-generale-maths", "terminale-generale-complementaires"]);
    expect(resolveGradeChoice("1ere-generale", [], "terminale-generale-maths", true)).toEqual({
      gradeLevel: "terminale-generale-maths",
      extraLevels: ["terminale-generale-expertes"],
    });
    expect(resolveGradeChoice("1ere-generale", [], "terminale-generale-complementaires", false)).toEqual({
      gradeLevel: "terminale-generale-complementaires",
      extraLevels: [],
    });
    expect(resolveGradeChoice("2nde", [], "1ere-generale", false)).toEqual({ gradeLevel: "1ere-generale", extraLevels: [] });
  });

  it("refuse un choix d'une autre année", () => {
    expect(resolveGradeChoice("2nde", [], "terminale-generale-maths", false)).toHaveProperty("error");
    expect(resolveGradeChoice("1ere-generale", [], "terminale-generale", false)).toHaveProperty("error");
    expect(resolveGradeChoice("1ere-generale", [], "terminale-generale-complementaires", true)).toHaveProperty("error");
  });

  it("à l'annulation, garde seulement un choix réellement fait", () => {
    const chosen = { needs_grade_choice: false, specialties_chosen_at: "2026-07-02" };
    expect(keepsOwnChoice("2nde", chosen)).toBe(true);
    expect(keepsOwnChoice("1ere-generale", chosen)).toBe(true);
    expect(keepsOwnChoice("1ere-generale", { needs_grade_choice: true, specialties_chosen_at: null })).toBe(false);
    // ancien passage : avancé sans choix, donc à restaurer
    expect(keepsOwnChoice("1ere-generale", { needs_grade_choice: false, specialties_chosen_at: null })).toBe(false);
    expect(keepsOwnChoice("6eme", chosen)).toBe(false);
  });
});
