import { describe, expect, it } from "vitest";
import { toImportedExercise, type PhotoExercise } from "@/lib/ai/exerciseFromPhoto";
import { compileHandAuthoredExercise } from "@/lib/ai/handAuthoredContent";

const empty = { title: "Q", content: "Calcule.", figure_json: "", grid_kind: "none" as const, grid_rows: [], options: [], answers: [], pairs: [], items: [], categories: [], category_items: [], explanation: "Car.", points: 2 };
const exercise = (...blocks: PhotoExercise["blocks"]): PhotoExercise => ({ readable: true, title: "T", description: "D", level: "ce1", difficulty_level: "easy", blocks });

describe("exercice depuis une photo", () => {
  it("reste en brouillon et suit le niveau choisi par l'admin", () => {
    const out = toImportedExercise(exercise({ ...empty, type: "text_input", answers: ["12"] }), "cm1");
    expect(out).toMatchObject({ status: "draft", level: "cm1" });
  });

  it("donne un contenu lisible par l'import, sans avertissement", () => {
    const { content, warnings } = compileHandAuthoredExercise(toImportedExercise(exercise(
      { ...empty, type: "text_input", answers: ["12"] },
      { ...empty, type: "qcm", options: ["1", "2", "3"], answers: ["1", "3"] },
      { ...empty, type: "true_false", options: ["Vrai", "Faux"], answers: ["Vrai"] },
      { ...empty, type: "fill_in_the_blank", grid_kind: "brick_pyramid", grid_rows: [[""], ["3", "4"]], answers: ["7"] },
      { ...empty, type: "text_input", answers: ["13"], figure_json: '{"type":"edufig","fig":{"kind":"graph","x":[-3,4],"curves":[{"expr":"2x - 1","name":"f"}]}}' },
    )) as Parameters<typeof compileHandAuthoredExercise>[0]);
    expect(warnings).toEqual([]);
    expect(content[0].blocks).toHaveLength(5);
    expect(content[0].blocks[3]).toMatchObject({ figureSpec: { kind: "brick_pyramid", levels: [[""], ["3", "4"]] } });
  });

  it("signale une figure illisible au lieu de la perdre en silence", () => {
    const { warnings } = compileHandAuthoredExercise(toImportedExercise(exercise({ ...empty, type: "text_input", answers: ["1"], figure_json: "{abc" })) as Parameters<typeof compileHandAuthoredExercise>[0]);
    expect(warnings.join()).toContain("figure");
  });
});
