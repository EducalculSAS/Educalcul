/** Réglages du calcul mental (admin > Calcul mental), rangés dans app_settings. Sans ligne en base, ces défauts s'appliquent. */
import { SCHOOL_LEVELS } from "@/lib/constants";
import { THEMES, THEME_IDS, type ThemeId } from "./themes";
import { DEFAULT_PAGE_TEXTS, PAGE_KEYS, type PageKey, type PageText } from "./pageTexts";

export const SETTINGS_KEY = "mental_math";
export const TABLE_MIN = 10;
export const TABLE_MAX = 20;

export interface MentalMathSettings {
  themes: Record<ThemeId, { enabled: boolean; levels: string[] }>;
  tableMax: number;
  pages: Record<PageKey, PageText>;
}

const LEVEL_VALUES = new Set(SCHOOL_LEVELS.map((l) => l.value));

const text = (v: unknown, fallback: string, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/** Toute valeur lue ou reçue passe ici : ce qui manque ou ne va pas reprend le défaut. */
export function normalizeSettings(raw: unknown): MentalMathSettings {
  const source = obj(raw);
  const themes = obj(source.themes);
  const pages = obj(source.pages);
  const max = Math.round(Number(source.tableMax));
  return {
    themes: Object.fromEntries(THEME_IDS.map((id) => {
      const t = obj(themes[id]);
      const levels = Array.isArray(t.levels) ? t.levels.filter((l): l is string => LEVEL_VALUES.has(l)) : THEMES[id].levels;
      return [id, { enabled: t.enabled !== false, levels }];
    })) as MentalMathSettings["themes"],
    tableMax: max >= TABLE_MIN && max <= TABLE_MAX ? max : TABLE_MAX,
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

export const enabledThemes = (s: MentalMathSettings) => THEME_IDS.filter((id) => s.themes[id].enabled);
