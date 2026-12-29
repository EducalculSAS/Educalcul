import { describe, expect, it } from "vitest";
import { formatDuration, periodBounds, summarizeStudyTime, type StudyRow } from "@/lib/studyTime";

const rows: StudyRow[] = [
  { day: "2026-03-01", kind: "course", itemId: 1, seconds: 600 },
  { day: "2026-03-09", kind: "course", itemId: 1, seconds: 120 },
  { day: "2026-03-10", kind: "quiz", itemId: 1, seconds: 60 },
];
const today = "2026-03-10";

describe("temps passé", () => {
  it("compte aujourd'hui dans les 7 jours", () => {
    expect(periodBounds("7", today)).toEqual({ from: "2026-03-04", to: today });
  });
  it("totalise par type et par contenu sur la période", () => {
    const week = summarizeStudyTime(rows, periodBounds("7", today));
    expect(week.total).toBe(180);
    expect(week.byKind).toEqual({ course: 120, exercise: 0, quiz: 60 });
    expect(summarizeStudyTime(rows, periodBounds("all", today)).items[0]).toEqual({ kind: "course", itemId: 1, seconds: 720 });
  });
  it("accepte deux dates inversées ou une seule", () => {
    expect(summarizeStudyTime(rows, periodBounds("custom", today, "2026-03-09", "2026-03-01")).total).toBe(720);
    expect(summarizeStudyTime(rows, periodBounds("custom", today, "2026-03-10", "")).total).toBe(60);
  });
  it("écrit les durées en clair", () => {
    expect([0, 30, 600, 3900].map(formatDuration)).toEqual(["0 min", "moins d'1 min", "10 min", "1 h 05"]);
  });
});
