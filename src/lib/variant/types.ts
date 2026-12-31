/** Une question (bloc d'exercice ou question de quiz) telle qu'enregistrée. */
export interface Question {
  id?: string | number;
  type?: string;
  content?: string;
  text?: string;
  options?: string[];
  correctAnswer?: unknown;
  explanation?: string;
  hints?: unknown;
  group_id?: string;
  group_intro?: string;
  blanks?: string[];
  pairs?: { left: string; right: string }[];
  items?: string[];
  categories?: string[];
  categoryItems?: { text: string; category: string }[];
  numberLineMin?: number;
  numberLineMax?: number;
  numberLineStep?: number;
  points?: number;
  [key: string]: unknown;
}

export const stemOf = (q: Question) => (typeof q.content === "string" ? "content" : "text");

/** Une question prouvée : ses nombres d'origine, et la même avec d'autres (ou rien si le tirage ne convient pas). */
export interface Recognized {
  literals: import("./literals").Literal[];
  keep: import("./literals").Literal[];
  make: (map: import("./literals").Mapping, random: () => number) => Question | null;
}
