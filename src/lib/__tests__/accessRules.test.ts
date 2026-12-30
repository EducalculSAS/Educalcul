import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));
vi.mock("@/lib/childCatalogLoaders", () => ({ loadPublishedCatalog: vi.fn(), loadPublishedFolders: vi.fn() }));

import { buildContentAccess, openCourses } from "@/lib/access/content";
import { isPartialCourse, limitLessons } from "@/lib/access/lessons";
import { ADMIN_RULES, FREE_RULES, RULE_FIELDS, rulesFromPlan, validateRules } from "@/lib/access/rules";
import { featureValue } from "@/lib/planFeatures";

describe("règles d'une formule", () => {
  it("aucun abonnement et fiche gratuite : la même définition, anciennes clés ignorées", () => {
    const sheet = { price: "0.00", features: { ai_daily_limit: 1, ai_access: "limited", access_level_exercises: "facile" } };
    expect(rulesFromPlan(null)).toEqual(FREE_RULES);
    expect(rulesFromPlan(sheet)).toEqual(FREE_RULES);
    expect(FREE_RULES.calia_messages_per_day).toBe(5);
    expect([FREE_RULES.courses_per_chapter, FREE_RULES.lessons_per_course, FREE_RULES.exercises_per_course, FREE_RULES.quizzes_per_course]).toEqual([1, 1, 2, 1]);
  });

  it("une formule payante garde ses droits", () => {
    const r = rulesFromPlan({ price: 10, features: { ai_access: "limited", ai_daily_limit: 10, calia_classe: true, max_children: 5, minigames_daily_limit: -1, access_level_exercises: "difficile", detailed_reports: true } });
    expect(r).toMatchObject({ courses_per_chapter: -1, lessons_per_course: -1, exercises_per_course: -1, exams: true, calia_messages_per_day: 10, calia_classe_turns_per_day: -1, max_children: 5, minigames_per_day: -1, reports: true });
  });

  it("la base surcharge le code, sauf valeur invalide", () => {
    const r = rulesFromPlan({ price: 0, features: { rules: { lessons_per_course: 3, quizzes_per_course: "beaucoup" } } });
    expect([r.lessons_per_course, r.quizzes_per_course]).toEqual([3, 1]);
  });

  it("validation de la saisie admin", () => {
    expect(validateRules({ exams: true, calia_messages_per_day: -1 })).toEqual({ rules: { exams: true, calia_messages_per_day: -1 } });
    for (const bad of [null, [], { inconnu: 1 }, { exams: 1 }, { minigames_per_day: -2 }, { max_children: 0 }, { difficulty_max: "dur" }]) {
      expect(validateRules(bad)).toHaveProperty("error");
    }
    expect(RULE_FIELDS.map((f) => f.key).sort()).toEqual(Object.keys(ADMIN_RULES).sort());
  });

  it("les droits affichés viennent des règles", () => {
    const free = { price: 0 };
    expect(featureValue("calia", free).label).toBe("5 / jour");
    expect(featureValue("courses", free).label).toBe("1re leçon, 1er cours de chaque chapitre");
    expect(featureValue("exercises", free).label).toBe("2 par cours ouvert");
    expect(featureValue("exams", free).included).toBe(false);
  });
});

const course = (id: number, folder_id: number, chapter_order: number) => ({ id, folder_id, chapter_order, title: `C${id}` });
const item = (id: number, course_id: number | null, display_order: number, extra = {}) => ({ id, course_id, display_order, difficulty_level: "moyen", ...extra });

describe("contenus ouverts", () => {
  const courses = [course(1, 11, 20), course(2, 11, 10), course(3, 12, 10), course(4, 12, 20)];

  it("ouvre le premier cours de chaque chapitre, dans l'ordre de l'admin", () => {
    expect([...openCourses(courses, 1)!].sort()).toEqual(["2", "3"]);
    expect(openCourses(courses, -1)).toBeNull();
  });

  it("2 exercices et 1 quiz par cours ouvert, rien sans cours ni d'un cours fermé", () => {
    const access = buildContentAccess(FREE_RULES, courses,
      [item(1, 2, 30), item(2, 2, 10), item(3, 2, 20), item(4, 1, 10), item(5, null, 1)],
      [item(7, 2, 2), item(8, 2, 1)]);
    expect([1, 2, 3, 4, 5].filter((id) => access.canExercise(item(id, id === 4 ? 1 : 2, 0)))).toEqual([2, 3]);
    expect([access.canQuiz(item(7, 2, 0)), access.canQuiz(item(8, 2, 0))]).toEqual([false, true]);
    expect([access.canCourse(2), access.canCourse(1), access.canCourse(null)]).toEqual([true, false, false]);
  });

  it("les sujets d'examen suivent leur seul interrupteur", () => {
    const exam = item(9, null, 1, { category: "examen" });
    expect(buildContentAccess(FREE_RULES, courses, [], []).canExercise(exam)).toBe(false);
    expect(buildContentAccess(ADMIN_RULES, [], [], []).canExercise(exam)).toBe(true);
  });

  it("formule complète : rien à filtrer ; difficulté limitée : le plus dur est fermé", () => {
    expect(buildContentAccess(ADMIN_RULES, [], [], []).unrestricted).toBe(true);
    const easy = buildContentAccess({ ...ADMIN_RULES, difficulty_max: "facile" }, [], [], []);
    expect(easy.canExercise(item(1, null, 1))).toBe(false);
    expect(easy.unrestricted).toBe(false);
  });
});

describe("leçons", () => {
  const chapters = [{ id: "a", title: "A", lessons: [{ id: "1", title: "L1", content: "x" }, { id: "2", title: "L2", content: "secret", exercises: [{ answer: "4" }] }] }, { id: "b", title: "B", blocks: [{ content: "secret" }], lessons: [{ id: "3", title: "L3", content: "secret" }] }];

  it("n'envoie que les titres au-delà de la limite", () => {
    const out = limitLessons(chapters, 1);
    expect(JSON.stringify(out)).not.toMatch(/secret|answer/);
    expect(out[0].lessons![0]).toEqual(chapters[0].lessons[0]);
    expect(out[1].lessons![0]).toMatchObject({ title: "L3", locked: true });
    expect(limitLessons(chapters, -1)).toBe(chapters);
    expect([isPartialCourse(3, 1), isPartialCourse(1, 1), isPartialCourse(9, -1)]).toEqual([true, false, false]);
  });
});
