// Config d'affichage des tarifs, éditable en admin et stockée en base
// (table app_settings, key 'pricing_config'). Ce fichier ne contient QUE des
// types + valeurs par défaut + normalisation — aucun accès base, donc
// importable côté client comme côté serveur.

import { DEFAULT_PERIODS, defaultPeriodLabel, isValidPeriodId, monthsOfPeriod, type BillingPeriod } from "./billingPeriods";

/** Ce qui s'affiche aux clients : l'admin masque / affiche chaque bloc sans rien supprimer. */
export interface PricingVisibility {
  /** Comparateur de formules (page /tarifs). */
  comparator: boolean;
  /** Bandeau « garantie » (page /tarifs). */
  guarantee: boolean;
  /** Mini-FAQ (page /tarifs). */
  faq: boolean;
}

export const DEFAULT_VISIBILITY: PricingVisibility = { comparator: true, guarantee: true, faq: true };

/** Présentation des formules : un onglet par période (Mensuel / Trimestriel…) ou une fiche par formule (Solo, Family…) avec le choix de la durée dedans. */
export type PricingLayout = "byPeriod" | "byPlan";

export interface PricingLabels {
  layout: PricingLayout;
  /** Étiquette « Populaire » automatique sur la fiche du milieu quand l'admin n'en a marqué aucune. */
  popularAuto: boolean;
  visibility: PricingVisibility;
  /** Libellés des quatre périodes historiques (conservé pour les anciens appelants ; la source est `periods`). */
  intervals: { month: string; quarter: string; semester: string; year: string };
  /** Périodes proposées aux clients (onglets Mensuel / Trimestriel…), dans l'ordre d'affichage : l'admin en ajoute, retire, renomme. */
  periods: BillingPeriod[];
}

export type PricingConfig = PricingLabels;

export const DEFAULT_PRICING_CONFIG: PricingConfig = {
  layout: "byPeriod",
  popularAuto: true,
  visibility: DEFAULT_VISIBILITY,
  intervals: { month: "Mensuel", quarter: "Trimestriel", semester: "Semestriel", year: "Annuel" },
  periods: DEFAULT_PERIODS,
};

const str = (v: unknown, fallback: string, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fallback);
/** Objet quelconque lu depuis la base ou un formulaire (jamais de confiance) : l'objet lui-même, ou `{}` si ce n'en est pas un. */
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/** Liste de périodes valide : identifiants connus et uniques, triés par durée ; au moins une période. Sans liste enregistrée,
 * on part des quatre historiques (avec les anciens libellés personnalisés). */
function normalizePeriods(raw: unknown, legacyIntervals: Record<string, unknown>): BillingPeriod[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_PERIODS.map((p) => ({ ...p, label: str(legacyIntervals?.[p.id], p.label) }));
  }
  const seen = new Set<string>();
  const out: BillingPeriod[] = [];
  for (const entry of raw) {
    const p = rec(entry);
    const id = String(p?.id ?? "").toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!isValidPeriodId(id) || seen.has(id)) continue;
    seen.add(id);
    out.push({ id, label: str(p?.label, defaultPeriodLabel(id), 40), months: monthsOfPeriod(id)! });
  }
  if (out.length === 0) return DEFAULT_PERIODS.slice(0, 1);
  return out.sort((a, b) => a.months - b.months);
}

/** Complète/nettoie une config brute (DB ou formulaire) avec les valeurs par défaut. */
export function normalizePricingConfig(raw: unknown): PricingConfig {
  const d = DEFAULT_PRICING_CONFIG;
  const r = rec(raw);
  const intervals = rec(r.intervals);

  const periods = normalizePeriods(r.periods, intervals);
  const labelOf = (id: string, fallback: string) => periods.find((p) => p.id === id)?.label ?? fallback;

  // Visible sauf si l'admin l'a masqué.
  const vis = rec(r.visibility);
  const visibility: PricingVisibility = {
    comparator: vis.comparator !== false,
    guarantee: vis.guarantee !== false,
    faq: vis.faq !== false,
  };

  return {
    layout: r.layout === "byPlan" ? "byPlan" : "byPeriod",
    popularAuto: r.popularAuto !== false,
    visibility,
    intervals: {
      month: labelOf("month", d.intervals.month),
      quarter: labelOf("quarter", d.intervals.quarter),
      semester: labelOf("semester", d.intervals.semester),
      year: labelOf("year", d.intervals.year),
    },
    periods,
  };
}
