import { describe, expect, it } from "vitest";
import { COURSE_JSON_TEMPLATE, EXERCISE_JSON_TEMPLATE, QUIZ_JSON_TEMPLATE } from "@/lib/jsonTemplates";
import { QUESTION_FIGURE_CATALOG } from "@/lib/figureCatalog";
import { compileHandAuthoredCourse, compileHandAuthoredExercise, compileHandAuthoredQuiz } from "@/lib/ai/handAuthoredContent";

/** Un modèle téléchargé doit s'importer tel quel : sans avertissement, avec ses figures dessinées. */
describe("modèles JSON téléchargeables", () => {
  it("le modèle d'exercice s'importe sans avertissement et dessine ses figures", () => {
    const { content, warnings } = compileHandAuthoredExercise(EXERCISE_JSON_TEMPLATE as never);
    expect(warnings).toEqual([]);
    const blocks = (content[0] as { blocks: { content: string }[] }).blocks;
    expect(blocks).toHaveLength(EXERCISE_JSON_TEMPLATE.content_json[0].blocks.length);
    expect(blocks[0].content).toContain("<svg");
    expect(blocks[1].content).toContain("<svg");
  });

  it("le modèle de quiz s'importe sans avertissement et dessine ses figures", () => {
    const { content, warnings } = compileHandAuthoredQuiz(QUIZ_JSON_TEMPLATE as never);
    expect(warnings).toEqual([]);
    expect(content).toHaveLength(QUIZ_JSON_TEMPLATE.content_json.length);
    expect((content[2] as { text: string }).text).toContain("<svg");
    expect((content[3] as { text: string }).text).toContain("<svg");
  });

  it("le modèle de cours s'importe sans avertissement et dessine sa figure", () => {
    const { content, warnings } = compileHandAuthoredCourse(COURSE_JSON_TEMPLATE as never);
    expect(warnings).toEqual([]);
    const lessons = (content[0] as { lessons: { content: string }[] }).lessons;
    expect(lessons[1].content).toContain("<svg");
  });

  it("chaque figure du catalogue se dessine dans une question d'exercice", () => {
    const figures = Object.entries(QUESTION_FIGURE_CATALOG).filter(([key, value]) => !key.startsWith("_") && (value as { type?: unknown })?.type);
    expect(figures.length).toBeGreaterThan(40);
    for (const [key, figure] of figures) {
      const { warnings } = compileHandAuthoredExercise({
        _format: "source",
        content_json: [{ blocks: [{ type: "text_input", content: "Question ?", correctAnswer: "1", explanation: "Parce que.", figure }] }],
      });
      expect({ key, warnings }).toEqual({ key, warnings: [] });
    }
  });
});
