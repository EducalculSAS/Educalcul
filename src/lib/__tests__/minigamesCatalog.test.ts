import { describe, expect, it } from "vitest";
import { formatClock, formatDuration, GAME_BY_KEY, shareText } from "@/lib/minigames/catalog";

describe("affichage des mini-jeux", () => {
  it("formate durées et chrono", () => {
    expect(formatDuration(72)).toBe("1 min 12 s");
    expect(formatDuration(48)).toBe("48 s");
    expect(formatDuration(null)).toBeNull();
    expect(formatClock(67)).toBe("1:07");
  });

  it("compose un résultat à partager sans dévoiler la grille", () => {
    const text = shareText(GAME_BY_KEY.fil, { date: "2026-11-11", score: 10, durationSeconds: 72, streak: 3 });
    expect(text).toBe("Educalcul · Le Fil d'Ariane du 11/11/2026\n10 points en 1 min 12 s · série de 3 jours");
    expect(shareText(GAME_BY_KEY.mathador, { date: "2026-11-11", score: 1 })).toContain("1 point");
  });
});
