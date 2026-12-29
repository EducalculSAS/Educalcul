import { addDays } from "@/lib/parisDate";

/** Temps actif d'un élève (table `study_time`) : périodes, totaux et affichage, pour l'espace parent et l'e-mail. */
export type StudyKind = "course" | "exercise" | "quiz";

export interface StudyRow {
  /** AAAA-MM-JJ, heure de Paris. */
  day: string;
  kind: StudyKind;
  itemId: number;
  seconds: number;
}

export type StudyPeriod = "7" | "30" | "all" | "custom";

/** Jours inclus. « 7 jours » = aujourd'hui et les 6 précédents ; une date laissée vide ne borne pas. */
export function periodBounds(period: StudyPeriod, today: string, from = "", to = ""): { from: string; to: string } {
  if (period === "7" || period === "30") return { from: addDays(today, 1 - Number(period)), to: today };
  if (period === "all") return { from: "", to: "9999-12-31" };
  if (from && to && from > to) return { from: to, to: from };
  return { from, to: to || "9999-12-31" };
}

export function summarizeStudyTime(rows: StudyRow[], { from, to }: { from: string; to: string }) {
  const byKind: Record<StudyKind, number> = { course: 0, exercise: 0, quiz: 0 };
  const items = new Map<string, { kind: StudyKind; itemId: number; seconds: number }>();
  for (const r of rows) {
    if (r.day < from || r.day > to || r.seconds <= 0) continue;
    byKind[r.kind] += r.seconds;
    const key = `${r.kind}:${r.itemId}`;
    const item = items.get(key) ?? { kind: r.kind, itemId: r.itemId, seconds: 0 };
    item.seconds += r.seconds;
    items.set(key, item);
  }
  return {
    total: byKind.course + byKind.exercise + byKind.quiz,
    byKind,
    items: [...items.values()].sort((a, b) => b.seconds - a.seconds),
  };
}

export function formatDuration(seconds: number): string {
  if (seconds > 0 && seconds < 60) return "moins d'1 min";
  const min = Math.round(seconds / 60);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
}
