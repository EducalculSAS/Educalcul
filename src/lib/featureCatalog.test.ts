import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { FEATURES, FEATURE_BY_KEY, blockingFeature } from "./featureCatalog";

describe("catalogue des fonctionnalités", () => {
  it("chaque clé est unique et chaque parent existe", () => {
    expect(new Set(FEATURES.map((f) => f.key)).size).toBe(FEATURES.length);
    for (const f of FEATURES) if (f.parent) expect(FEATURE_BY_KEY.has(f.parent)).toBe(true);
  });

  it("chaque page et chaque API couverte existe dans l'application", () => {
    // Les jeux de grille partagent les dossiers « [game] ».
    const exists = (path: string) => [path, path.replace(/minigames\/(fil|temples|parcelles)/, "minigames/[game]")].some((p) => existsSync(join(process.cwd(), "src/app", p)));
    for (const f of FEATURES) {
      for (const p of f.pages ?? []) expect(exists(p.replace(/\/$/, "")), `${f.key} → ${p}`).toBe(true);
      for (const a of f.apis ?? []) expect(exists(a.prefix), `${f.key} → ${a.prefix}`).toBe(true);
    }
  });

  it("couper « À revoir » ou « Examens » bloque leurs pages et API, rien d'autre", () => {
    expect(blockingFeature("/child/revisions", "GET", new Set(["revisions"]))?.key).toBe("revisions");
    expect(blockingFeature("/api/child/review/session", "POST", new Set(["revisions"]))?.key).toBe("revisions");
    expect(blockingFeature("/child/examens", "GET", new Set(["exams"]))?.key).toBe("exams");
    expect(blockingFeature("/child/cours", "GET", new Set(["exams", "revisions"]))).toBeNull();
  });

  it("le forum reste lisible quand seule la publication est coupée", () => {
    const off = new Set(["forum_posting"]);
    expect(blockingFeature("/api/forum/posts", "GET", off)).toBeNull();
    expect(blockingFeature("/api/forum/posts", "POST", off)?.key).toBe("forum_posting");
    expect(blockingFeature("/child/forum", "GET", off)).toBeNull();
    expect(blockingFeature("/api/forum/posts/abc/view", "POST", off)).toBeNull();
  });

  it("couper un parent coupe ses enfants (mini-jeux)", () => {
    expect(blockingFeature("/child/minigames/mathador", "GET", new Set(["minigames"]))?.key).toBeDefined();
    expect(blockingFeature("/api/calia/describe-figure", "POST", new Set(["calia_classe"]))?.key).toBe("calia_classe");
  });
});
