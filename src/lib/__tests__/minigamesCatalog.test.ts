import { describe, expect, it } from "vitest";
import { formatClock, formatCountdown, formatDuration, GAME_BY_KEY, secondsToNextSheet, shareText } from "@/lib/minigames/catalog";

describe("affichage des mini-jeux", () => {
  it("formate durées, chrono et compte à rebours", () => {
    expect(formatDuration(72)).toBe("1 min 12 s");
    expect(formatDuration(48)).toBe("48 s");
    expect(formatDuration(null)).toBeNull();
    expect(formatClock(67)).toBe("1:07");
    expect(formatCountdown(5 * 3600 + 12 * 60)).toBe("5 h 12 min");
    expect(formatCountdown(40)).toBe("moins d'une minute");
  });

  it("compte jusqu'à minuit en temps universel", () => {
    expect(secondsToNextSheet(new Date("2026-11-11T22:00:00Z"))).toBe(3600); // hiver : minuit à Paris = 23 h UTC
    expect(secondsToNextSheet(new Date("2026-07-01T21:00:00Z"))).toBe(3600); // été : 22 h UTC
  });

  it("compose un résultat à partager sans dévoiler la grille", () => {
    const text = shareText(GAME_BY_KEY.fil, { date: "2026-11-11", score: 10, durationSeconds: 72, streak: 3 });
    expect(text).toBe("Educalcul · Le Fil d'Ariane du 11/11/2026\n10 points en 1 min 12 s · série de 3 jours");
    expect(shareText(GAME_BY_KEY.mathador, { date: "2026-11-11", score: 1 })).toContain("1 point");
  });
});
