import { describe, expect, it } from "vitest";
import {
  DEFAULT_SEASON_CALENDAR,
  DEFAULT_SITE_SEASON,
  easterSunday,
  isDayMonth,
  isFullDate,
  isSeasonPath,
  isSeasonPreference,
  normalizeSiteSeason,
  resolveSeason,
  resolveSiteSeason,
  seasonForDate,
  seasonInitScript,
  validateSiteSeason,
  type SeasonCalendar,
  type SiteSeason,
} from "@/lib/season";

const d = (s: string) => { const [y, m, dd] = s.split("-").map(Number); return new Date(y, m - 1, dd); };
const cal = (patch: Partial<SeasonCalendar>): SeasonCalendar => ({ ...DEFAULT_SEASON_CALENDAR, ...patch });

describe("thème automatique selon le calendrier d'origine", () => {
  it("Noël du 1er décembre au 6 janvier", () => {
    expect(seasonForDate(d("2026-12-01"))).toBe("noel");
    expect(seasonForDate(d("2027-01-06"))).toBe("noel");
    expect(seasonForDate(d("2027-01-07"))).toBe("classique");
    expect(seasonForDate(d("2026-11-30"))).toBe("classique");
  });
  it("Pâques : une semaine avant et après (dimanche de Pâques calculé)", () => {
    expect(seasonForDate(d("2027-03-28"))).toBe("paques"); // Pâques 2027
    expect(seasonForDate(d("2026-04-05"))).toBe("paques"); // Pâques 2026
    expect(seasonForDate(d("2026-04-12"))).toBe("paques");
    expect(seasonForDate(d("2026-03-29"))).toBe("paques");
    expect(seasonForDate(d("2026-03-28"))).toBe("classique");
    expect(seasonForDate(d("2026-04-20"))).toBe("classique");
  });
  it("Coupe du monde 2026", () => {
    expect(seasonForDate(d("2026-06-11"))).toBe("foot");
    expect(seasonForDate(d("2026-07-19"))).toBe("foot");
    expect(seasonForDate(d("2026-07-20"))).toBe("classique");
  });
  it("Halloween du 20 octobre au 2 novembre", () => {
    expect(seasonForDate(d("2026-10-31"))).toBe("halloween");
    expect(seasonForDate(d("2026-11-03"))).toBe("classique");
  });
  it("un choix explicite l'emporte sur le calendrier", () => {
    expect(resolveSeason("foot", d("2026-12-25"))).toBe("foot");
    expect(resolveSeason("classique", d("2026-12-25"))).toBe("classique");
    expect(resolveSeason("auto", d("2026-12-25"))).toBe("noel");
  });
  it("seules les valeurs connues sont acceptées", () => {
    expect(isSeasonPreference("noel")).toBe(true);
    expect(isSeasonPreference("admin")).toBe(false);
  });
});

describe("calendrier modifiable par l'admin", () => {
  it("de nouvelles dates de Noël sont suivies (début en novembre, fin en janvier)", () => {
    const c = cal({ noel: { from: "11-15", to: "01-10" } });
    expect(seasonForDate(d("2026-11-14"), c)).toBe("classique");
    expect(seasonForDate(d("2026-11-15"), c)).toBe("noel");
    expect(seasonForDate(d("2027-01-10"), c)).toBe("noel");
    expect(seasonForDate(d("2027-01-11"), c)).toBe("classique");
  });
  it("une période dans l'année (sans passer le 31 décembre) fonctionne aussi", () => {
    const c = cal({ halloween: { from: "10-01", to: "10-31" } });
    expect(seasonForDate(d("2026-10-01"), c)).toBe("halloween");
    expect(seasonForDate(d("2026-10-31"), c)).toBe("halloween");
    expect(seasonForDate(d("2026-11-01"), c)).toBe("classique");
  });
  it("Pâques : le nombre de jours avant et après se règle", () => {
    const c = cal({ paques: { before: 2, after: 10 } });
    expect(seasonForDate(d("2026-04-02"), c)).toBe("classique");
    expect(seasonForDate(d("2026-04-03"), c)).toBe("paques");
    expect(seasonForDate(d("2026-04-15"), c)).toBe("paques");
    expect(seasonForDate(d("2026-04-16"), c)).toBe("classique");
    // 0 et 0 : le dimanche de Pâques seulement
    const only = cal({ paques: { before: 0, after: 0 } });
    expect(seasonForDate(d("2026-04-05"), only)).toBe("paques");
    expect(seasonForDate(d("2026-04-04"), only)).toBe("classique");
    expect(seasonForDate(d("2026-04-06"), only)).toBe("classique");
  });
  it("on peut ajouter, changer ou retirer des périodes de compétition", () => {
    const added = cal({ foot: [...DEFAULT_SEASON_CALENDAR.foot, { from: "2027-09-10", to: "2027-09-20" }] });
    expect(seasonForDate(d("2027-09-15"), added)).toBe("foot");
    expect(seasonForDate(d("2027-09-15"))).toBe("classique");
    expect(seasonForDate(d("2026-06-15"), cal({ foot: [] }))).toBe("classique");
  });
  it("Noël passe avant Pâques, Coupe du monde et Halloween quand des dates se chevauchent", () => {
    const c = cal({ noel: { from: "10-01", to: "01-06" }, halloween: { from: "10-20", to: "11-02" } });
    expect(seasonForDate(d("2026-10-31"), c)).toBe("noel");
  });
  it("le dimanche de Pâques calculé pour l'affichage est le même que celui du calendrier", () => {
    for (const year of [2025, 2026, 2027, 2028, 2030]) {
      const easter = easterSunday(year);
      const only = cal({ paques: { before: 0, after: 0 } });
      expect(seasonForDate(easter, only), String(year)).toBe("paques");
      expect(seasonForDate(new Date(year, easter.getMonth(), easter.getDate() + 1), only), String(year)).toBe("classique");
    }
    expect(easterSunday(2026).toDateString()).toBe(d("2026-04-05").toDateString());
    expect(easterSunday(2027).toDateString()).toBe(d("2027-03-28").toDateString());
  });
  it("le réglage du site dit le thème à afficher", () => {
    const site: SiteSeason = { mode: "auto", calendar: cal({ noel: { from: "11-15", to: "01-10" } }) };
    expect(resolveSiteSeason(site, d("2026-11-20"))).toBe("noel");
    expect(resolveSiteSeason({ ...site, mode: "classique" }, d("2026-11-20"))).toBe("classique");
    expect(resolveSiteSeason({ ...site, mode: "foot" }, d("2026-11-20"))).toBe("foot");
  });
});

describe("validation du réglage", () => {
  it("accepte le réglage d'origine", () => {
    const r = validateSiteSeason(DEFAULT_SITE_SEASON);
    expect(r.ok).toBe(true);
  });
  it("vérifie les dates (jour et mois réels, 29 février accepté)", () => {
    expect(isDayMonth("02-29")).toBe(true);
    expect(isDayMonth("02-30")).toBe(false);
    expect(isDayMonth("13-01")).toBe(false);
    expect(isDayMonth("1-1")).toBe(false);
    expect(isFullDate("2026-06-11")).toBe(true);
    expect(isFullDate("2026-02-30")).toBe(false);
    expect(isFullDate("1999-01-01")).toBe(false);
    expect(isFullDate("2026-6-11")).toBe(false);
  });
  it("refuse, en français, ce qui n'a pas de sens", () => {
    const bad = (patch: Record<string, unknown>) => validateSiteSeason({ mode: "auto", calendar: { ...DEFAULT_SEASON_CALENDAR, ...patch } });
    expect(validateSiteSeason(null)).toEqual({ ok: false, error: "Réglage invalide." });
    expect(validateSiteSeason({ mode: "printemps", calendar: DEFAULT_SEASON_CALENDAR })).toEqual({ ok: false, error: "Thème inconnu." });
    expect(validateSiteSeason({ mode: "auto" })).toEqual({ ok: false, error: "Calendrier manquant." });
    expect(bad({ noel: { from: "12-32", to: "01-06" } })).toMatchObject({ ok: false, error: expect.stringMatching(/Noël/) });
    expect(bad({ noel: { from: "12-01", to: "12-01" } })).toMatchObject({ ok: false, error: expect.stringMatching(/deux jours différents/) });
    expect(bad({ paques: { before: 31, after: 7 } })).toMatchObject({ ok: false, error: expect.stringMatching(/Pâques/) });
    expect(bad({ paques: { before: 1.5, after: 7 } })).toMatchObject({ ok: false });
    expect(bad({ foot: [{ from: "2026-07-19", to: "2026-06-11" }] })).toMatchObject({ ok: false, error: expect.stringMatching(/la fin est avant le début/) });
    expect(bad({ foot: [{ from: "2026-13-01", to: "2026-14-01" }] })).toMatchObject({ ok: false, error: expect.stringMatching(/dates invalides/) });
    expect(bad({ foot: Array.from({ length: 13 }, () => ({ from: "2026-06-01", to: "2026-06-02" })) })).toMatchObject({ ok: false });
    expect(bad({ halloween: "n'importe quoi" })).toMatchObject({ ok: false, error: expect.stringMatching(/Halloween/) });
  });
  it("ne garde que les champs connus (rien d'autre n'est enregistré)", () => {
    const r = validateSiteSeason({ mode: "noel", extra: "x", calendar: { ...DEFAULT_SEASON_CALENDAR, noel: { from: "12-01", to: "01-06", note: "x" }, autre: 1 } });
    expect(r.ok && JSON.stringify(r.value)).toBe(JSON.stringify({ mode: "noel", calendar: DEFAULT_SEASON_CALENDAR }));
  });
  it("un réglage enregistré abîmé est réparé partie par partie, le site ne casse jamais", () => {
    expect(normalizeSiteSeason(null)).toEqual(DEFAULT_SITE_SEASON);
    expect(normalizeSiteSeason("n'importe quoi")).toEqual(DEFAULT_SITE_SEASON);
    const repaired = normalizeSiteSeason({ mode: "foot", calendar: { noel: { from: "11-15", to: "01-10" }, paques: "cassé", foot: [{ from: "x", to: "y" }], halloween: { from: "10-01", to: "10-31" } } });
    expect(repaired.mode).toBe("foot");
    expect(repaired.calendar.noel).toEqual({ from: "11-15", to: "01-10" });
    expect(repaired.calendar.paques).toEqual(DEFAULT_SEASON_CALENDAR.paques);
    expect(repaired.calendar.foot).toEqual(DEFAULT_SEASON_CALENDAR.foot);
    expect(repaired.calendar.halloween).toEqual({ from: "10-01", to: "10-31" });
    expect(normalizeSiteSeason({ mode: "inconnu", calendar: DEFAULT_SEASON_CALENDAR }).mode).toBe("auto");
  });
});

describe("script de démarrage (appliqué avant le premier affichage)", () => {
  const runInit = (site: SiteSeason, pathname: string) => {
    const attrs: Record<string, string> = {};
    const fakeDoc = { documentElement: { setAttribute: (k: string, v: string) => { attrs[k] = v; } } };
    const fakeWindow: Record<string, unknown> = {};
    new Function("window", "document", "location", seasonInitScript(site))(fakeWindow, fakeDoc, { pathname });
    return { attrs, window: fakeWindow };
  };
  const fixed = (mode: SiteSeason["mode"]): SiteSeason => ({ mode, calendar: DEFAULT_SEASON_CALENDAR });
  // Toute l'année en « Noël » : le résultat ne dépend pas du jour où le test tourne.
  const alwaysNoel: SiteSeason = { mode: "auto", calendar: cal({ noel: { from: "01-01", to: "12-31" } }) };

  it("est du JavaScript valide et applique le thème choisi dans les espaces connectés", () => {
    expect(runInit(fixed("halloween"), "/child/dashboard").attrs["data-season"]).toBe("halloween");
    expect(runInit(fixed("noel"), "/parent/profile").attrs["data-season"]).toBe("noel");
    expect(runInit(fixed("foot"), "/admin/profile").attrs["data-season"]).toBe("foot");
  });
  it("suit le calendrier du site en mode Automatique", () => {
    expect(runInit(alwaysNoel, "/child/dashboard").attrs["data-season"]).toBe("noel");
  });
  it("le thème Classique n'ajoute rien", () => {
    expect(runInit(fixed("classique"), "/child/dashboard").attrs["data-season"]).toBeUndefined();
  });
  it("retient le réglage du site pour la suite de la navigation", () => {
    expect(runInit(alwaysNoel, "/").window.__EDUCALCUL_SEASON).toEqual(alwaysNoel);
  });
  it("les pages publiques ne reçoivent jamais le thème de saison", () => {
    for (const p of ["/", "/offres", "/tarifs", "/programmes/6eme", "/calia-tuteur-ia-maths", "/a-propos", "/auth/connexion"]) {
      expect(runInit(fixed("noel"), p).attrs["data-season"], p).toBeUndefined();
    }
    expect(isSeasonPath("/child")).toBe(true);
    expect(isSeasonPath("/childish")).toBe(false);
    expect(isSeasonPath("/")).toBe(false);
  });
});
