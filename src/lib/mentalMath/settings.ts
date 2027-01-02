/** Réglages du calcul mental (admin > Automatismes), rangés dans app_settings. Sans ligne en base, ces défauts s'appliquent. */
import { SCHOOL_LEVELS } from "@/lib/constants";
import { isKind, kindOf, type KindId, type Skill } from "./kinds";
import { defaultSkills, PREVIOUS } from "./progression";
import { DEFAULT_PAGE_TEXTS, PAGE_KEYS, type PageKey, type PageText } from "./pageTexts";

export const SETTINGS_KEY = "mental_math";
export const TABLE_MIN = 10;
export const TABLE_MAX = 20;
export const SKILLS_MAX = 30;

export interface MentalMathSettings {
  /** Compétences de chaque classe, dans l'ordre d'apprentissage. */
  levels: Record<string, Skill[]>;
  tableMax: number;
  pages: Record<PageKey, PageText>;
}

const text = (v: unknown, fallback: string, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const clamp = (v: unknown, lo: number, hi: number, fallback: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback;
};

/** Les anciens réglages ne coupaient que des thèmes entiers : un thème coupé reste coupé. */
const OLD_THEMES: Record<string, KindId[]> = {
  addition: ["add", "complement", "double", "addNear"],
  soustraction: ["sub"],
  multiplication: ["tables", "timesOne", "times25"],
  division: ["division", "half"],
  puissances: ["squares", "cubes", "powers", "powerRules"],
  equations: ["equationSimple", "equation", "equationBoth"],
  developpement: ["develop", "developDouble"],
  factorisation: ["factorCommon", "factorTrinomial"],
  identites: ["identityExpand", "identityFactor"],
};

export function normalizeSkills(raw: unknown[]): Skill[] {
  const ids = new Set<string>();
  return raw.map(obj).filter((s) => isKind(s.kind)).slice(0, SKILLS_MAX).map((s) => {
    const kind = s.kind as KindId;
    const [lo, hi] = kindOf(kind).range;
    const max = clamp(s.max, lo, hi, hi);
    const min = Math.max(lo, Math.min(max, clamp(s.min, 0, hi, lo)));
    let id = typeof s.id === "string" && s.id ? s.id.slice(0, 40) : `${kind}-1`;
    for (let n = 2; ids.has(id); n++) id = `${kind}-${n}`;
    ids.add(id);
    return { id, kind, min, max, enabled: s.enabled !== false };
  });
}

/** Toute valeur lue ou reçue passe ici : ce qui manque ou ne va pas reprend le défaut. */
export function normalizeSettings(raw: unknown): MentalMathSettings {
  const source = obj(raw);
  const levels = obj(source.levels);
  const themes = obj(source.themes);
  const off = new Set(Object.entries(OLD_THEMES).filter(([theme]) => obj(themes[theme]).enabled === false).flatMap(([, kinds]) => kinds));
  const pages = obj(source.pages);
  return {
    levels: Object.fromEntries(SCHOOL_LEVELS.map(({ value }) => [
      value,
      Array.isArray(levels[value])
        ? normalizeSkills(levels[value] as unknown[])
        : defaultSkills(value).map((s) => (off.has(s.kind) ? { ...s, enabled: false } : s)),
    ])),
    tableMax: clamp(source.tableMax, TABLE_MIN, TABLE_MAX, TABLE_MAX),
    pages: Object.fromEntries(PAGE_KEYS.map((key) => {
      const p = obj(pages[key]);
      const d = DEFAULT_PAGE_TEXTS[key];
      const faq = Array.isArray(p.faq)
        ? p.faq.map(obj).map((f) => ({ q: text(f.q, "", 200), a: text(f.a, "", 1000) })).filter((f) => f.q && f.a).slice(0, 10)
        : d.faq;
      return [key, { title: text(p.title, d.title, 120), intro: text(p.intro, d.intro, 600), faq }];
    })) as MentalMathSettings["pages"],
  };
}

export interface LevelSkills { level: string; skills: Skill[] }

/** Les classes qui ont quelque chose à travailler, avec leurs seules compétences actives. */
export const activeLevels = (s: MentalMathSettings): LevelSkills[] =>
  SCHOOL_LEVELS.map(({ value }) => ({ level: value, skills: s.levels[value].filter((k) => k.enabled) })).filter((l) => l.skills.length > 0);

/** La classe de l'élève, ou la dernière classe d'avant qui a des compétences. */
export function startLevel(levels: LevelSkills[], grade: string | null | undefined): string {
  for (let level = grade ?? ""; level; level = PREVIOUS[level]) {
    if (levels.some((l) => l.level === level)) return level;
  }
  return levels[0]?.level ?? "";
}
