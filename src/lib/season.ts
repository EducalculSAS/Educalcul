/**
 * Thème du site (saisonnier), indépendant du mode clair/sombre : Noël, Pâques, Coupe du monde, Halloween… Il change les
 * couleurs d'accent, la couleur principale des boutons et ajoute une animation légère (flocons, œufs, ballons, chauves-souris).
 *
 * Le thème est UN réglage du site, le même pour tout le monde (parents, élèves, admins) : un admin le choisit dans son profil
 * (enregistré dans app_settings, clé « site_season », voir src/lib/siteSeason.ts). Deux façons de le choisir :
 *  - un thème fixe (Classique, Noël, Pâques, Coupe du monde, Halloween) ;
 *  - « Automatique » : le thème suit un calendrier DONT LES DATES SE MODIFIENT dans l'admin (par défaut : Noël du 1er décembre
 *    au 6 janvier, Pâques une semaine avant et après, Coupe du monde 2026/2028/2030, Halloween du 20 octobre au 2 novembre).
 * Il ne s'affiche que dans les espaces connectés (parent, élève, admin, tableau de bord). Appliqué avant le premier affichage par
 * le script de démarrage (voir seasonInitScript), couleurs dans globals.css (html[data-season]).
 */
export const SEASONS = ["classique", "noel", "paques", "foot", "halloween"] as const;
export type Season = (typeof SEASONS)[number];
/** Choix de l'admin : un thème fixe, ou « auto » (suit le calendrier). */
export type SeasonPreference = Season | "auto";

export const SEASON_LABEL: Record<SeasonPreference, string> = {
  auto: "Automatique",
  classique: "Classique",
  noel: "Noël",
  paques: "Pâques",
  foot: "Coupe du monde",
  halloween: "Halloween",
};
export const SEASON_HINT: Record<SeasonPreference, string> = {
  auto: "Suit le calendrier ci-dessous : Noël en décembre, Pâques, la Coupe du monde, Halloween… Les dates se modifient.",
  classique: "Les couleurs habituelles d'Educalcul, sans animation de saison.",
  noel: "Flocons de neige, rouge et vert sapin.",
  paques: "Œufs et pétales, couleurs pastel.",
  foot: "Ballons et vert pelouse, pour les grandes compétitions.",
  halloween: "Chauves-souris, orange citrouille et violet nuit.",
};

/**
 * Le thème de saison ne concerne que les espaces connectés (parent, élève, admin), comme le mode sombre : les pages
 * publiques (accueil, offres, tarifs, programmes, Calia, À propos…) gardent toujours les couleurs habituelles
 * d'Educalcul, sans animation, quel que soit le choix.
 */
const SEASON_PREFIXES = ["/parent", "/child", "/admin", "/dashboard", "/u"] as const;
export const isSeasonPath = (pathname: string | null | undefined) =>
  !!pathname && SEASON_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));

export const isSeasonPreference = (v: unknown): v is SeasonPreference => v === "auto" || (SEASONS as readonly string[]).includes(v as string);

/* ───────────────────────── Calendrier du mode « Automatique » ───────────────────────── */

/** Période qui revient chaque année : « MM-JJ » à « MM-JJ » (peut passer le 31 décembre, comme Noël). */
export interface YearlyPeriod {
  from: string;
  to: string;
}
/** Période datée, une seule fois : « AAAA-MM-JJ » à « AAAA-MM-JJ » (Coupe du monde, Euro). */
export interface DatedPeriod {
  from: string;
  to: string;
}

export interface SeasonCalendar {
  noel: YearlyPeriod;
  /** Pâques : nombre de jours avant et après le dimanche de Pâques (calculé chaque année). */
  paques: { before: number; after: number };
  foot: DatedPeriod[];
  halloween: YearlyPeriod;
}

/** Le réglage du site : le thème choisi, et le calendrier utilisé quand le choix est « Automatique ». */
export interface SiteSeason {
  mode: SeasonPreference;
  calendar: SeasonCalendar;
}

export const DEFAULT_SEASON_CALENDAR: SeasonCalendar = {
  noel: { from: "12-01", to: "01-06" },
  paques: { before: 7, after: 7 },
  foot: [
    { from: "2026-06-11", to: "2026-07-19" },
    { from: "2028-06-09", to: "2028-07-09" },
    { from: "2030-06-08", to: "2030-07-21" },
  ],
  halloween: { from: "10-20", to: "11-02" },
};

export const DEFAULT_SITE_SEASON: SiteSeason = { mode: "auto", calendar: DEFAULT_SEASON_CALENDAR };

/** Nombre maximal de périodes de compétition dans le calendrier. */
export const MAX_FOOT_PERIODS = 12;
export const MAX_EASTER_DAYS = 30;

/**
 * Saison que le calendrier donne pour une date. Fonction AUTONOME (aucune dépendance au reste du fichier) : son code est recopié
 * tel quel dans le script de démarrage (seasonInitScript), qui tourne avant le chargement du site. Ordre de priorité : Noël,
 * Pâques, Coupe du monde, Halloween.
 */
export function seasonForDateWith(d: Date, cal: SeasonCalendar): Season {
  const y = d.getFullYear();
  const pad = (n: number) => (n < 10 ? "0" : "") + n;
  const md = pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const inYearly = (r: { from: string; to: string }) => (r.from <= r.to ? md >= r.from && md <= r.to : md >= r.from || md <= r.to);
  if (inYearly(cal.noel)) return "noel";
  // Pâques (algorithme de Meeus) : le calendrier dit combien de jours avant et après le dimanche de Pâques
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), dayOfMonth = ((h + l - 7 * m + 114) % 31) + 1;
  const dayNumber = (yy: number, mm: number, day: number) => Math.round(Date.UTC(yy, mm, day) / 86400000);
  const today = dayNumber(y, d.getMonth(), d.getDate()), easter = dayNumber(y, month - 1, dayOfMonth);
  if (today >= easter - cal.paques.before && today <= easter + cal.paques.after) return "paques";
  // Grandes compétitions de football (Coupe du monde, Euro)
  const ymd = y + "-" + md;
  for (let j = 0; j < cal.foot.length; j += 1) if (ymd >= cal.foot[j].from && ymd <= cal.foot[j].to) return "foot";
  if (inYearly(cal.halloween)) return "halloween";
  return "classique";
}

/** Saison d'une date avec le calendrier donné (par défaut, le calendrier d'origine). */
export const seasonForDate = (d: Date, calendar: SeasonCalendar = DEFAULT_SEASON_CALENDAR): Season => seasonForDateWith(d, calendar);

/** Dimanche de Pâques d'une année (pour afficher la date aux admins qui règlent la période de Pâques). */
export function easterSunday(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(year, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}

/** Thème réellement affiché : le choix de l'admin, ou celui du calendrier si le choix est « Automatique ». */
export const resolveSeason = (pref: SeasonPreference, now: Date = new Date(), calendar: SeasonCalendar = DEFAULT_SEASON_CALENDAR): Season =>
  pref === "auto" ? seasonForDate(now, calendar) : pref;

export const resolveSiteSeason = (site: SiteSeason, now: Date = new Date()): Season => resolveSeason(site.mode, now, site.calendar);

/* ───────────────────────── Validation du réglage (avant enregistrement, et à la lecture) ───────────────────────── */

/** « MM-JJ » existant dans le calendrier (le 29 février est accepté). */
export function isDayMonth(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{2}-\d{2}$/.test(v)) return false;
  const month = Number(v.slice(0, 2)), day = Number(v.slice(3));
  const probe = new Date(2024, month - 1, day); // 2024 : année bissextile
  return probe.getMonth() === month - 1 && probe.getDate() === day;
}

/** « AAAA-MM-JJ » existant. */
export function isFullDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const year = Number(v.slice(0, 4)), month = Number(v.slice(5, 7)), day = Number(v.slice(8));
  if (year < 2000 || year > 2100) return false;
  const probe = new Date(year, month - 1, day);
  return probe.getFullYear() === year && probe.getMonth() === month - 1 && probe.getDate() === day;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isEasterDays = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= MAX_EASTER_DAYS;

/** Vérifie un réglage reçu d'un formulaire : renvoie le réglage propre, ou le premier problème en français. */
export function validateSiteSeason(raw: unknown): { ok: true; value: SiteSeason } | { ok: false; error: string } {
  if (!isRecord(raw)) return { ok: false, error: "Réglage invalide." };
  if (!isSeasonPreference(raw.mode)) return { ok: false, error: "Thème inconnu." };
  const cal = raw.calendar;
  if (!isRecord(cal)) return { ok: false, error: "Calendrier manquant." };

  const yearly = (name: string, v: unknown): YearlyPeriod | string => {
    if (!isRecord(v) || !isDayMonth(v.from) || !isDayMonth(v.to)) return `Dates de ${name} invalides.`;
    if (v.from === v.to) return `${name} : le début et la fin doivent être deux jours différents.`;
    return { from: v.from, to: v.to };
  };
  const noel = yearly("Noël", cal.noel);
  if (typeof noel === "string") return { ok: false, error: noel };
  const halloween = yearly("Halloween", cal.halloween);
  if (typeof halloween === "string") return { ok: false, error: halloween };

  const easter = cal.paques;
  if (!isRecord(easter) || !isEasterDays(easter.before) || !isEasterDays(easter.after)) {
    return { ok: false, error: `Pâques : un nombre de jours entre 0 et ${MAX_EASTER_DAYS} avant et après.` };
  }

  if (!Array.isArray(cal.foot) || cal.foot.length > MAX_FOOT_PERIODS) return { ok: false, error: `Coupe du monde : ${MAX_FOOT_PERIODS} périodes au plus.` };
  const foot: DatedPeriod[] = [];
  for (const [index, p] of cal.foot.entries()) {
    if (!isRecord(p) || !isFullDate(p.from) || !isFullDate(p.to)) return { ok: false, error: `Coupe du monde, période ${index + 1} : dates invalides.` };
    if (p.from > p.to) return { ok: false, error: `Coupe du monde, période ${index + 1} : la fin est avant le début.` };
    foot.push({ from: p.from, to: p.to });
  }

  return { ok: true, value: { mode: raw.mode, calendar: { noel, paques: { before: easter.before, after: easter.after }, foot, halloween } } };
}

/** Lit un réglage enregistré, même abîmé : ce qui est invalide est remplacé par la valeur d'origine (le site ne casse jamais). */
export function normalizeSiteSeason(raw: unknown): SiteSeason {
  const strict = validateSiteSeason(raw);
  if (strict.ok) return strict.value;
  const base = isRecord(raw) ? raw : {};
  const mode = isSeasonPreference(base.mode) ? base.mode : DEFAULT_SITE_SEASON.mode;
  const cal = isRecord(base.calendar) ? base.calendar : {};
  const part = <T,>(name: keyof SeasonCalendar, fallback: T): T => {
    const probe = validateSiteSeason({ mode: "auto", calendar: { ...DEFAULT_SEASON_CALENDAR, [name]: cal[name] } });
    return probe.ok ? (probe.value.calendar[name] as unknown as T) : fallback;
  };
  return {
    mode,
    calendar: {
      noel: part("noel", DEFAULT_SEASON_CALENDAR.noel),
      paques: part("paques", DEFAULT_SEASON_CALENDAR.paques),
      foot: part("foot", DEFAULT_SEASON_CALENDAR.foot),
      halloween: part("halloween", DEFAULT_SEASON_CALENDAR.halloween),
    },
  };
}

/* ───────────────────────── Côté navigateur ───────────────────────── */

type SeasonWindow = Window & { __EDUCALCUL_SEASON?: SiteSeason };

/** Le réglage connu de cette page : celui du script de démarrage, ou le réglage d'origine. */
export function currentSiteSeason(): SiteSeason {
  return (typeof window !== "undefined" && (window as SeasonWindow).__EDUCALCUL_SEASON) || DEFAULT_SITE_SEASON;
}

/** Thème réellement affiché sur cette page : celui du site, mais seulement dans les espaces connectés. */
export function syncSeasonToPath(pathname: string = window.location.pathname) {
  const s = isSeasonPath(pathname) ? resolveSiteSeason(currentSiteSeason()) : "classique";
  if (s === "classique") document.documentElement.removeAttribute("data-season");
  else document.documentElement.setAttribute("data-season", s);
  window.dispatchEvent(new CustomEvent("educalcul:season", { detail: s }));
}

/** Retient le réglage du site (reçu du serveur) puis l'applique à la page courante. */
export function applySiteSeason(site: SiteSeason) {
  (window as SeasonWindow).__EDUCALCUL_SEASON = site;
  syncSeasonToPath();
}

/**
 * Script de démarrage (voir src/app/api/boot-script/route.ts) : retient le réglage du site et applique le thème avant le
 * premier affichage, sans clignotement. Le réglage est écrit dans le script par le serveur.
 */
export function seasonInitScript(site: SiteSeason): string {
  return `try{var ss0=${JSON.stringify(site)};window.__EDUCALCUL_SEASON=ss0;if(/^\\/(parent|child|admin|dashboard|u)(\\/|$)/.test(location.pathname)){var sf=${seasonForDateWith.toString()};var ss=ss0.mode==="auto"?sf(new Date(),ss0.calendar):ss0.mode;if(ss&&ss!=="classique"&&/^(noel|paques|foot|halloween)$/.test(ss))document.documentElement.setAttribute("data-season",ss)}}catch(e){}`;
}
