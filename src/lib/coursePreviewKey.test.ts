import { describe, expect, it } from "vitest";
import { coursePreviewKey } from "./coursePreviewKey";

describe("coursePreviewKey", () => {
  it("garde la position d'un aperçu, qui n'a pas d'identifiant", () => {
    expect(coursePreviewKey(undefined, "Titre")).toBe("apercu-cours:Titre");
    expect(coursePreviewKey("preview", "Titre")).toBe("apercu-cours:Titre");
  });
  it("laisse les vrais cours et la démo à leur propre enregistrement", () => {
    expect(coursePreviewKey(1704, "Titre")).toBeNull();
    expect(coursePreviewKey("demo", "Titre")).toBeNull();
  });
});
