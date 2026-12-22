"use client";

import CheckMark from "@/components/ui/CheckMark";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, ChevronDown, Code2, Copy, RotateCcw } from "lucide-react";
import GlassDialog from "@/components/ui/GlassDialog";
import GlassButton from "@/components/ui/GlassButton";
import GlassSwitch from "@/components/ui/GlassSwitch";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { EDUFIG_PRESETS, PRESET_FAMILIES, presetDefaults, type FigPreset, type PresetFamily } from "@/lib/figures/presets";
import { normalizeEduFig } from "@/lib/figures/normalize";
import { eduFigHtml, renderEduFig } from "@/lib/figures/render";
import { checkFigureAgainstText } from "@/lib/figures/check";
import type { EduFig, FigSize } from "@/lib/figures/types";

/**
 * Atelier de figures de l'admin, en trois étapes :
 *  1. Type : on choisit une figure sur sa vignette (la vignette EST la figure, dessinée par le moteur du site) ;
 *  2. Réglages : quelques cases (sommets, longueurs, angles…), l'aperçu suit en direct ;
 *  3. Présentation : légende, taille, figure manipulable. Le code de la figure (JSON EduFig) reste disponible,
 *     replié, pour les ajustements qu'aucun réglage ne propose.
 * Sous l'aperçu, une seule liste des problèmes (triangle impossible, point inconnu, figure qui contredit l'énoncé).
 */
const INPUT =
  "w-full rounded-xl border border-[rgba(197,161,72,0.35)] bg-white px-3 py-2 text-sm text-[var(--greek-blue)] outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/25 dark:bg-[#0f1a2e] dark:text-[#e6ecf7]";

type Step = "type" | "settings" | "present";
type Params = Record<string, string | number | boolean>;
type Source = { kind: "preset"; preset: FigPreset; params: Params } | { kind: "code"; json: string };

const STEPS: { id: Step; label: string }[] = [
  { id: "type", label: "1. Figure" },
  { id: "settings", label: "2. Réglages" },
  { id: "present", label: "3. Présentation" },
];

/** Vignettes : chaque modèle dessiné une fois avec ses valeurs par défaut. */
function useThumbnails(): Map<string, string> {
  return useMemo(() => {
    const out = new Map<string, string>();
    for (const p of EDUFIG_PRESETS) {
      try {
        const n = normalizeEduFig(p.build(presetDefaults(p)));
        if (n.fig) out.set(p.id, renderEduFig({ ...n.fig, size: "s" }).svg);
      } catch {
        /* vignette absente : la carte reste lisible avec son titre */
      }
    }
    return out;
  }, []);
}

export default function EduFigEditor({
  initial,
  statement,
  onInsert,
  onClose,
}: {
  initial?: EduFig;
  /** Énoncé autour de la figure : sert à vérifier qu'ils disent la même chose. */
  statement?: string;
  onInsert: (html: string, fig: EduFig) => void;
  onClose: () => void;
}) {
  const thumbs = useThumbnails();
  const [step, setStep] = useState<Step>(initial ? "present" : "type");
  const [family, setFamily] = useState<PresetFamily>("geometry");
  const [source, setSource] = useState<Source>(() =>
    initial ? { kind: "code", json: JSON.stringify(stripPresentation(initial), null, 2) } : { kind: "preset", preset: EDUFIG_PRESETS[0], params: presetDefaults(EDUFIG_PRESETS[0]) },
  );
  const [caption, setCaption] = useState(initial?.caption ?? "");
  const [size, setSize] = useState<FigSize>(initial?.size ?? "m");
  const [interactive, setInteractive] = useState(!!initial?.interactive);
  /** Quadrillage choisi à la main ; null = celui du modèle (activé seulement quand il sert : repère, transformations). */
  const [gridChoice, setGridChoice] = useState<boolean | null>(null);
  const [codeOpen, setCodeOpen] = useState(!!initial);
  const [draft, setDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // La figure courante : celle du modèle réglé, ou celle du code.
  const { fig, errors } = useMemo(() => {
    if (source.kind === "preset") {
      try {
        return normalizeEduFig(source.preset.build(source.params));
      } catch {
        return { fig: null, errors: ["Valeurs incomplètes : vérifie les réglages."] };
      }
    }
    return normalizeEduFig(source.json);
  }, [source]);

  const gridOn = fig?.kind === "geometry" ? (gridChoice ?? fig.grid === true) : fig?.kind === "graph" ? (gridChoice ?? fig.grid !== false) : false;
  const final: EduFig | null = useMemo(() => {
    if (!fig) return null;
    const base = { ...fig, caption: caption.trim() || undefined, size: size === "m" ? undefined : size, interactive: interactive || undefined };
    if (base.kind === "geometry") return { ...base, grid: gridOn || undefined };
    if (base.kind === "graph") return { ...base, grid: gridOn ? undefined : false };
    return base;
  }, [fig, caption, size, interactive, gridOn]);
  const rendered = useMemo(() => (final ? renderEduFig(final) : null), [final]);
  const coherence = useMemo(() => (final && statement ? checkFigureAgainstText(final, statement) : []), [final, statement]);
  const problems = [...new Set([...errors, ...(rendered?.errors ?? []), ...coherence])];
  const code = useMemo(() => (fig ? JSON.stringify(stripPresentation(fig), null, 2) : source.kind === "code" ? source.json : ""), [fig, source]);

  const choose = (p: FigPreset) => {
    setSource({ kind: "preset", preset: p, params: presetDefaults(p) });
    setDraft(null);
    setGridChoice(null);
    setStep("settings");
  };
  const setParam = (key: string, value: string | boolean) => {
    if (source.kind === "preset") setSource({ ...source, params: { ...source.params, [key]: value } });
  };
  const applyDraft = () => {
    if (draft === null) return;
    setSource({ kind: "code", json: draft });
    setDraft(null);
  };
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* presse-papiers indisponible : le code reste sélectionnable */
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const canInsert = !!final && !!rendered?.svg;
  const insert = () => {
    if (final && rendered?.svg) {
      onInsert(eduFigHtml(final), final);
      onClose();
    }
  };

  return (
    <GlassDialog
      title={initial ? "Modifier la figure" : "Nouvelle figure"}
      onClose={onClose}
      wide="xl"
      footer={(
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <GlassButton variant="ghost" onClick={onClose}>Annuler</GlassButton>
          <div className="flex flex-wrap items-center gap-2">
            {stepIndex > 0 && (
              <GlassButton variant="ghost" onClick={() => setStep(STEPS[stepIndex - 1].id)}>
                <ArrowLeft className="h-4 w-4" />
                Retour
              </GlassButton>
            )}
            {stepIndex < STEPS.length - 1 && step !== "type" && (
              <GlassButton variant="ghost" onClick={() => setStep(STEPS[stepIndex + 1].id)}>
                Suivant
                <ArrowRight className="h-4 w-4" />
              </GlassButton>
            )}
            <GlassButton variant="navy" disabled={!canInsert} onClick={insert}>
              {initial ? "Enregistrer la figure" : "Insérer la figure"}
            </GlassButton>
          </div>
        </div>
      )}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Étapes */}
        <div className="min-w-0 space-y-4">
          <nav aria-label="Étapes" className="flex flex-wrap gap-1.5">
            {STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                aria-current={s.id === step ? "step" : undefined}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  s.id === step
                    ? "bg-[var(--greek-blue)] text-white"
                    : i < stepIndex
                      ? "bg-[var(--greek-cream)] text-[var(--greek-blue)]"
                      : "border border-[rgba(197,161,72,0.35)] text-gray-500"
                }`}
              >
                {s.label}
              </button>
            ))}
          </nav>

          {step === "type" && (
            <section className="space-y-3">
              <p className="text-sm text-gray-500">Choisis le type de figure. Tu régleras ses mesures à l&apos;étape suivante.</p>
              <div className="-mx-1 overflow-x-auto px-1 pb-1">
                <GlassSegmentedControl
                  size="sm"
                  value={family}
                  onChange={(v) => setFamily(v as PresetFamily)}
                  options={PRESET_FAMILIES.filter((f) => EDUFIG_PRESETS.some((p) => p.family === f.id)).map((f) => ({ id: f.id, label: f.label }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
                {EDUFIG_PRESETS.filter((p) => p.family === family).map((p) => {
                  const active = source.kind === "preset" && source.preset.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => choose(p)}
                      className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition-colors ${
                        active ? "border-[var(--greek-blue)] ring-2 ring-[var(--greek-blue)]/20" : "border-[rgba(197,161,72,0.3)] hover:border-[var(--greek-gold)]"
                      }`}
                    >
                      <span
                        aria-hidden
                        className="edu-fig ef-thumb !m-0 flex h-24 items-center justify-center bg-white p-1.5 dark:bg-[#111c31]"
                        dangerouslySetInnerHTML={{ __html: thumbs.get(p.id) ?? "" }}
                      />
                      <span className="border-t border-[rgba(197,161,72,0.2)] px-2.5 py-2">
                        <span className="block text-sm font-bold leading-tight text-[var(--greek-blue)]">{p.label}</span>
                        <span className="mt-0.5 block text-xs leading-snug text-gray-500 line-clamp-2">{p.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === "settings" && (
            <section className="space-y-4">
              {source.kind === "preset" ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[var(--greek-blue)]">{source.preset.label}</h3>
                      <p className="text-sm text-gray-500">{source.preset.description}</p>
                    </div>
                    <button type="button" onClick={() => setStep("type")} className="shrink-0 text-xs font-semibold text-[var(--greek-blue)] underline-offset-2 hover:underline">
                      Changer de figure
                    </button>
                  </div>
                  {source.preset.params.length === 0 ? (
                    <p className="text-sm text-gray-500">Ce modèle n&apos;a pas de réglage. Passe à la présentation, ou modifie son code.</p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {source.preset.params.filter((prm) => prm.type !== "bool").map((prm) => (
                        <label key={prm.key} className={`block ${prm.type === "text" && String(prm.default).length > 14 ? "sm:col-span-2" : ""}`}>
                          <span className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">{prm.label}</span>
                          {prm.type === "select" ? (
                            <select className={INPUT} value={String(source.params[prm.key])} onChange={(e) => setParam(prm.key, e.target.value)}>
                              {prm.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                          ) : (
                            <input
                              className={INPUT}
                              inputMode={prm.type === "number" ? "decimal" : "text"}
                              value={String(source.params[prm.key] ?? "")}
                              onChange={(e) => setParam(prm.key, e.target.value)}
                            />
                          )}
                          {prm.help && <span className="mt-1 block text-xs text-gray-500">{prm.help}</span>}
                        </label>
                      ))}
                    </div>
                  )}
                  {source.preset.params.some((prm) => prm.type === "bool") && (
                    <div className="divide-y divide-[rgba(197,161,72,0.2)] rounded-2xl border border-[rgba(197,161,72,0.25)]">
                      {source.preset.params.filter((prm) => prm.type === "bool").map((prm) => (
                        <div key={prm.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
                          <span className="text-sm text-[var(--greek-blue)]">{prm.label}</span>
                          <GlassSwitch checked={source.params[prm.key] === true} label={prm.label} onChange={(v) => setParam(prm.key, v)} />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-[rgba(197,161,72,0.25)] p-4">
                  <p className="text-sm text-[var(--greek-blue)]">Cette figure est décrite par son code (étape 3).</p>
                  <p className="mt-1 text-xs text-gray-500">Pour la refaire avec des réglages simples, choisis un modèle : la figure actuelle sera remplacée.</p>
                  <button type="button" onClick={() => setStep("type")} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--greek-blue)] hover:underline">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Repartir d&apos;un modèle
                  </button>
                </div>
              )}
            </section>
          )}

          {step === "present" && (
            <section className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Légende (facultative)</span>
                <input className={INPUT} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Ex. Le triangle ABC est rectangle en B." />
              </label>
              <div>
                <span className="mb-1 block text-xs font-semibold text-gray-600 dark:text-gray-300">Taille</span>
                <GlassSegmentedControl size="sm" value={size} onChange={(v) => setSize(v as FigSize)} options={[{ id: "s", label: "Petite" }, { id: "m", label: "Moyenne" }, { id: "l", label: "Grande" }]} />
              </div>
              {(final?.kind === "geometry" || final?.kind === "graph") && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[rgba(197,161,72,0.25)] px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--greek-blue)]">Fond quadrillé</p>
                    <p className="text-xs text-gray-500">Utile pour lire des coordonnées ou compter des carreaux. Sinon, mieux vaut un fond uni.</p>
                  </div>
                  <GlassSwitch checked={gridOn} label="Fond quadrillé" onChange={setGridChoice} />
                </div>
              )}
              {final?.kind === "geometry" && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[rgba(197,161,72,0.25)] px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--greek-blue)]">Figure manipulable</p>
                    <p className="text-xs text-gray-500">L&apos;élève déplace les points marqués « free » dans le code.</p>
                  </div>
                  <GlassSwitch checked={interactive} label="Figure manipulable" onChange={setInteractive} />
                </div>
              )}

              {/* Code : replié par défaut, pour les ajustements qu'aucun réglage ne propose. */}
              <div className="rounded-2xl border border-[rgba(197,161,72,0.25)]">
                <button type="button" onClick={() => setCodeOpen(!codeOpen)} aria-expanded={codeOpen} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--greek-blue)]">
                    <Code2 className="h-4 w-4" />
                    Code de la figure
                  </span>
                  <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${codeOpen ? "rotate-180" : ""}`} />
                </button>
                {codeOpen && (
                  <div className="space-y-2 border-t border-[rgba(197,161,72,0.2)] p-4">
                    <p className="text-xs text-gray-500">
                      Pour ajouter un point, coder un angle, changer une couleur… Les champs sont expliqués dans le modèle JSON téléchargeable (section des figures).
                    </p>
                    <textarea
                      className={`${INPUT} min-h-[16rem] font-mono text-xs`}
                      spellCheck={false}
                      value={draft ?? code}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <GlassButton variant="navy" size="sm" disabled={draft === null} onClick={applyDraft}>Appliquer le code</GlassButton>
                      {draft !== null && <GlassButton variant="ghost" size="sm" onClick={() => setDraft(null)}>Annuler les changements</GlassButton>}
                      <GlassButton variant="ghost" size="sm" onClick={copyCode}>
                        <Copy className="h-3.5 w-3.5" />
                        {copied ? "Copié" : "Copier"}
                      </GlassButton>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Aperçu */}
        <div className="order-first min-w-0 space-y-3 self-start lg:sticky lg:top-0 lg:order-none">
          <p className="text-xs font-semibold text-[var(--greek-bronze)]">Aperçu, tel que l&apos;élève le verra</p>
          {rendered?.svg ? (
            <figure
              className="edu-fig !my-0"
              data-size={size}
              dangerouslySetInnerHTML={{ __html: rendered.svg + (caption.trim() ? `<figcaption>${caption.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;")}</figcaption>` : "") }}
            />
          ) : (
            <div className="rounded-[20px] border border-dashed border-[rgba(197,161,72,0.5)] p-10 text-center text-sm text-gray-500">
              {step === "type" ? "Choisis une figure : elle apparaîtra ici." : "La figure ne peut pas encore être dessinée."}
            </div>
          )}
          {problems.length > 0 ? (
            <ul className="space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10">
              {problems.map((p) => (
                <li key={p} className="flex gap-2 text-sm text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          ) : final && rendered?.svg ? (
            <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
              <CheckMark className="h-4 w-4" />
              {statement ? "Figure dessinée à l'échelle et conforme à l'énoncé." : "Figure dessinée à l'échelle."}
            </p>
          ) : null}
        </div>
      </div>
    </GlassDialog>
  );
}

/** Le code montré à l'admin : la figure seule (la présentation se règle avec les cases de l'étape 3). */
function stripPresentation(fig: EduFig): Omit<EduFig, "caption" | "size" | "interactive"> {
  const { caption: _c, size: _s, interactive: _i, ...rest } = fig;
  void _c; void _s; void _i;
  return rest;
}
