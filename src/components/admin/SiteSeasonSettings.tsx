"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import SectionTitle from "@/components/SectionTitle";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { supabase } from "@/lib/supabaseClient";
import { errMessage } from "@/lib/safeError";
import {
  DEFAULT_SEASON_CALENDAR,
  DEFAULT_SITE_SEASON,
  MAX_EASTER_DAYS,
  MAX_FOOT_PERIODS,
  SEASON_HINT,
  SEASON_LABEL,
  applySiteSeason,
  easterSunday,
  normalizeSiteSeason,
  resolveSiteSeason,
  validateSiteSeason,
  type SeasonCalendar,
  type SeasonPreference,
  type SiteSeason,
} from "@/lib/season";

const ORDER: SeasonPreference[] = ["auto", "classique", "noel", "paques", "foot", "halloween"];
/** Nuancier d'aperçu (couleur principale, accent) de chaque thème. */
const SWATCH: Record<string, [string, string]> = {
  classique: ["#0f1e3a", "#c5a148"],
  noel: ["#123f2b", "#c8102e"],
  paques: ["#3b2a6b", "#6fae3c"],
  foot: ["#0b4d24", "#e2b400"],
  halloween: ["#2a1035", "#ff7a18"],
};
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const FIELD = "px-3 py-2 border border-[rgba(197,161,72,0.25)] rounded-xl text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/20";

const daysInMonth = (month: number) => new Date(2024, month, 0).getDate(); // 2024 : le 29 février existe

/** Jour + mois (sans année) : « 12-01 » = 1er décembre, chaque année. */
function DayMonthPicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const month = Number(value.slice(0, 2)) || 1;
  const day = Number(value.slice(3)) || 1;
  const set = (m: number, d: number) => onChange(`${String(m).padStart(2, "0")}-${String(Math.min(d, daysInMonth(m))).padStart(2, "0")}`);
  return (
    <span className="inline-flex items-center gap-1.5">
      <select aria-label={`${label} : jour`} className={`${FIELD} !px-2`} value={day} onChange={(e) => set(month, Number(e.target.value))}>
        {Array.from({ length: daysInMonth(month) }, (_, i) => i + 1).map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>
      <select aria-label={`${label} : mois`} className={`${FIELD} !px-2`} value={month} onChange={(e) => set(Number(e.target.value), day)}>
        {MONTHS.map((name, i) => (
          <option key={name} value={i + 1}>{name}</option>
        ))}
      </select>
    </span>
  );
}

/** Un mot (« du », « au ») et son champ : ils restent ensemble quand la ligne passe à la ligne, sur téléphone. */
function Field({ word, children }: { word: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      {word}
      {children}
    </span>
  );
}

function Swatch({ season }: { season: string }) {
  const [a, b] = SWATCH[season] ?? SWATCH.classique;
  return (
    <span className="flex shrink-0 overflow-hidden rounded-xl border border-[rgba(197,161,72,0.25)]" aria-hidden="true">
      <span className="w-6 h-6" style={{ background: a }} />
      <span className="w-6 h-6" style={{ background: b }} />
    </span>
  );
}

function Row({ season, children }: { season: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-3 border-t border-[rgba(197,161,72,0.2)] first:border-t-0">
      <Swatch season={season} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-gray-800 mb-1.5">{SEASON_LABEL[season as SeasonPreference]}</p>
        {children}
      </div>
    </div>
  );
}

/**
 * Carte « Thème du site » du profil admin : UN réglage, le même pour tout le monde (parents, élèves, admins), qui change les couleurs
 * et l'animation des espaces connectés. Soit un thème fixe, soit « Automatique » : le thème suit un calendrier dont les dates se
 * modifient ici. Rien n'est appliqué aux autres utilisateurs avant « Enregistrer pour tout le monde ».
 */
export default function SiteSeasonSettings() {
  const [saved, setSaved] = useState<SiteSeason | null>(null);
  const [draft, setDraft] = useState<SiteSeason>(DEFAULT_SITE_SEASON);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const authHeaders = async (extra?: Record<string, string>) => {
    const { data: { session } } = await supabase.auth.getSession();
    return { Authorization: `Bearer ${session?.access_token || ""}`, ...extra };
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/site-season", { headers: await authHeaders() });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Impossible de charger le réglage");
        if (!alive) return;
        const site = normalizeSiteSeason(body.site);
        setSaved(site);
        setDraft(site);
      } catch (e: unknown) {
        if (alive) setMessage({ type: "error", text: errMessage(e, "Impossible de charger le réglage") });
      }
    })();
    return () => { alive = false; };
  }, []);

  const checked = useMemo(() => validateSiteSeason(draft), [draft]);
  const dirty = saved !== null && JSON.stringify(draft) !== JSON.stringify(saved);
  const shown = resolveSiteSeason(draft);
  const year = new Date().getFullYear();
  const easter = easterSunday(year);

  const setCalendar = (patch: Partial<SeasonCalendar>) => setDraft((d) => ({ ...d, calendar: { ...d.calendar, ...patch } }));
  const setFoot = (index: number, patch: Partial<{ from: string; to: string }>) =>
    setCalendar({ foot: draft.calendar.foot.map((p, i) => (i === index ? { ...p, ...patch } : p)) });

  const save = async () => {
    if (!checked.ok) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/site-season", {
        method: "PUT",
        headers: await authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify(checked.value),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Enregistrement impossible");
      const site = normalizeSiteSeason(body.site);
      setSaved(site);
      setDraft(site);
      applySiteSeason(site); // l'admin le voit tout de suite ; les autres à leur prochain chargement (une minute au plus)
      setMessage({ type: "success", text: "Enregistré : tout le monde voit ce thème, dans la minute qui suit." });
    } catch (e: unknown) {
      setMessage({ type: "error", text: errMessage(e, "Enregistrement impossible") });
    } finally {
      setSaving(false);
    }
  };

  const fmt = (d: Date) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] p-6">
      <SectionTitle emblem="star" divider>Thème du site</SectionTitle>
      <p className="text-sm text-gray-500 mb-4">
        Un seul réglage, le même pour tout le monde : parents, élèves et admins. Il change les couleurs et l&apos;animation des espaces connectés (pas des pages publiques).
      </p>

      <GlassSegmentedControl value={draft.mode} onChange={(mode) => setDraft((d) => ({ ...d, mode: mode as SeasonPreference }))} options={ORDER.map((id) => ({ id, label: SEASON_LABEL[id] }))} />

      <div className="mt-4 flex items-center gap-4">
        <span className="flex shrink-0 overflow-hidden rounded-xl border border-[rgba(197,161,72,0.25)]" aria-hidden="true">
          <span className="w-9 h-9" style={{ background: SWATCH[shown][0] }} />
          <span className="w-9 h-9" style={{ background: SWATCH[shown][1] }} />
        </span>
        <div>
          <p className="font-medium text-gray-800">
            {SEASON_LABEL[draft.mode]}
            {draft.mode === "auto" && <span className="text-gray-500 font-normal"> · en ce moment : {SEASON_LABEL[shown]}</span>}
          </p>
          <p className="text-sm text-gray-500">{SEASON_HINT[draft.mode]}</p>
        </div>
      </div>

      {draft.mode === "auto" && (
        <div className="mt-5 rounded-2xl border border-[rgba(197,161,72,0.25)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <h3 className="font-bold text-[var(--greek-blue)]">Dates du mode Automatique</h3>
            <GlassButton size="sm" variant="ghost" onClick={() => setCalendar({ ...DEFAULT_SEASON_CALENDAR, foot: DEFAULT_SEASON_CALENDAR.foot.map((p) => ({ ...p })) })}>
              <RotateCcw size={16} />
              Rétablir les dates d&apos;origine
            </GlassButton>
          </div>
          <p className="text-sm text-gray-500 mb-2">En dehors de ces périodes, le site garde ses couleurs habituelles. Noël passe avant Pâques, puis la Coupe du monde, puis Halloween si des dates se chevauchent.</p>

          <Row season="noel">
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <Field word="du"><DayMonthPicker label="Noël, début" value={draft.calendar.noel.from} onChange={(from) => setCalendar({ noel: { ...draft.calendar.noel, from } })} /></Field>
              <Field word="au"><DayMonthPicker label="Noël, fin" value={draft.calendar.noel.to} onChange={(to) => setCalendar({ noel: { ...draft.calendar.noel, to } })} /></Field>
              <span className="text-gray-400">(chaque année)</span>
            </div>
          </Row>

          <Row season="paques">
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <span className="inline-flex items-center gap-2">
                <input type="number" aria-label="Pâques : jours avant" className={`${FIELD} w-20`} min={0} max={MAX_EASTER_DAYS} value={draft.calendar.paques.before}
                  onChange={(e) => setCalendar({ paques: { ...draft.calendar.paques, before: Number(e.target.value) } })} />
                jours avant et
              </span>
              <span className="inline-flex items-center gap-2">
                <input type="number" aria-label="Pâques : jours après" className={`${FIELD} w-20`} min={0} max={MAX_EASTER_DAYS} value={draft.calendar.paques.after}
                  onChange={(e) => setCalendar({ paques: { ...draft.calendar.paques, after: Number(e.target.value) } })} />
                jours après le dimanche de Pâques
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">Pâques {year} : {fmt(easter)} (la date est calculée chaque année).</p>
          </Row>

          <Row season="foot">
            <div className="space-y-2">
              {draft.calendar.foot.length === 0 && <p className="text-sm text-gray-500">Aucune période : le thème Coupe du monde ne s&apos;active pas tout seul.</p>}
              {draft.calendar.foot.map((period, index) => (
                <div key={index} className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                  <Field word="du"><input type="date" aria-label={`Coupe du monde, période ${index + 1} : début`} className={FIELD} value={period.from} onChange={(e) => setFoot(index, { from: e.target.value })} /></Field>
                  <Field word="au">
                    <input type="date" aria-label={`Coupe du monde, période ${index + 1} : fin`} className={FIELD} value={period.to} onChange={(e) => setFoot(index, { to: e.target.value })} />
                    <GlassIconButton icon={Trash2} color="red" size="sm" aria-label={`Supprimer la période ${index + 1}`} onClick={() => setCalendar({ foot: draft.calendar.foot.filter((_, i) => i !== index) })} />
                  </Field>
                </div>
              ))}
              <GlassButton size="sm" variant="outline" disabled={draft.calendar.foot.length >= MAX_FOOT_PERIODS}
                onClick={() => setCalendar({ foot: [...draft.calendar.foot, { from: `${year}-06-01`, to: `${year}-07-01` }] })}>
                <Plus size={16} />
                Ajouter une période
              </GlassButton>
            </div>
          </Row>

          <Row season="halloween">
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <Field word="du"><DayMonthPicker label="Halloween, début" value={draft.calendar.halloween.from} onChange={(from) => setCalendar({ halloween: { ...draft.calendar.halloween, from } })} /></Field>
              <Field word="au"><DayMonthPicker label="Halloween, fin" value={draft.calendar.halloween.to} onChange={(to) => setCalendar({ halloween: { ...draft.calendar.halloween, to } })} /></Field>
              <span className="text-gray-400">(chaque année)</span>
            </div>
          </Row>
        </div>
      )}

      {!checked.ok && <p role="alert" className="mt-4 text-sm text-red-700">{checked.error}</p>}
      {message && (
        <div role="status" className={`mt-4 rounded-xl border px-4 py-3 text-sm ${message.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}>
          {message.text}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <GlassButton size="sm" variant="navy" disabled={!dirty || !checked.ok || saving} onClick={() => void save()}>
          <Save size={16} />
          {saving ? "Enregistrement…" : "Enregistrer pour tout le monde"}
        </GlassButton>
        {dirty && <span className="text-sm text-gray-500">Modifications non enregistrées : personne d&apos;autre ne les voit encore.</span>}
      </div>
    </div>
  );
}
