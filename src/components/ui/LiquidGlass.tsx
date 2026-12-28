"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type ReactNode } from "react";
import type { GlassLayerProps, GlassOptics } from "@/components/liquid-glass/glass-layer";
import type { GlassLensProps } from "@/components/liquid-glass/glass-lens";

/**
 * Le moteur de verre liquide (WebGL, src/components/liquid-glass) est chargé APRÈS l'affichage de la page, quand le navigateur est
 * libre : il ne ralentit pas l'ouverture. En attendant, et sur les appareils sans WebGL2, chaque composant garde son apparence CSS.
 */
type PopupKit = Pick<typeof import("@/components/liquid-glass/glass-popup"), "useGlassPopup" | "GlassPopupAnchor" | "GlassPopupSurface">;
type Kit = { popup: PopupKit | null; Layer: ComponentType<GlassLayerProps>; Lens: ComponentType<GlassLensProps> };

let allowed: boolean | null = null;
/**
 * L'appareil a-t-il une carte graphique utilisable ? Sinon (WebGL2 absent ou émulé par le processeur, où chaque dessin bloquerait la
 * page), ou si la personne demande moins de transparence, le MÊME style est dessiné en CSS (« verre léger » dans globals.css) :
 * mêmes reflets, mêmes gonflements, seule la déformation du fond manque.
 */
function canUseLiquid(): boolean {
  if (allowed !== null) return allowed;
  if (matchMedia("(prefers-reduced-transparency: reduce)").matches) return (allowed = false);
  if (foundSlowBefore()) return (allowed = false);
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return (allowed = false);
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return (allowed = !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer));
}

const SLOW_KEY = "educalcul-liquid-slow";
const SLOW_DAYS = 7;
function foundSlowBefore(): boolean {
  try {
    const at = Number(localStorage.getItem(SLOW_KEY));
    return at > 0 && Date.now() - at < SLOW_DAYS * 86_400_000;
  } catch { return false; }
}

/** Dernier filet : si la page se fige plusieurs fois juste après l'arrivée du verre, cet appareil garde l'apparence CSS pendant une
 * semaine (dès la prochaine page chargée). Safari ne mesure pas les blocages : rien ne change pour lui. */
function watchSpeed() {
  if (typeof PerformanceObserver === "undefined" || !PerformanceObserver.supportedEntryTypes?.includes("longtask")) return;
  let blocked = 0;
  const observer = new PerformanceObserver((list) => { blocked += list.getEntries().filter((e) => e.duration > 300).length; });
  observer.observe({ type: "longtask" });
  setTimeout(() => {
    observer.disconnect();
    if (blocked < 3) return;
    try { localStorage.setItem(SLOW_KEY, String(Date.now())); } catch { /* stockage refusé : on réessaiera */ }
  }, 6000);
}

const never = () => () => {};
/** Pour les contrôles qui ont leur propre dessin (interrupteur, case, curseur). */
export function useLiquidAllowed(): boolean {
  return useSyncExternalStore(never, canUseLiquid, () => false);
}

let kit: Kit | null = null;
let asked = false;
const listeners = new Set<() => void>();

function loadKit() {
  if (asked) return;
  asked = true;
  const load = () => {
    if (!canUseLiquid()) return;
    void Promise.all([import("@/components/liquid-glass/glass-layer"), import("@/components/liquid-glass/glass-lens"), import("@/components/liquid-glass/glass-popup"), import("@/components/liquid-glass/engine")])
      .then(async ([layer, lens, popup, { getGlassEngine, prepareGlassEngine, QUALITY }]) => {
        const nav = navigator as Navigator & { deviceMemory?: number };
        if ((nav.deviceMemory ?? 8) <= 4) QUALITY.dpr = 1.5;
        await prepareGlassEngine();
        // Sans WebGL2, les menus gardent leur version CSS.
        kit = { popup: getGlassEngine() ? popup : null, Layer: layer.GlassLayer, Lens: lens.GlassLens };
        listeners.forEach((l) => l());
        watchSpeed();
      })
      // Hors ligne ou fichier introuvable : l'apparence CSS reste, on réessaiera au prochain composant affiché.
      .catch(() => { asked = false; });
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(load, { timeout: 2500 });
  else setTimeout(load, 300);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  loadKit();
  return () => { listeners.delete(listener); };
}

function useKit(): Kit | null {
  return useSyncExternalStore(subscribe, () => kit, () => null);
}

/** Faux tant que le verre dessiné par la carte graphique n'est pas là : le composant joue alors sa version CSS. */
export function useLiquidReady(): boolean {
  return useKit() !== null;
}

/** Menus qui sortent de leur bouton : voir GlassPopover. */
export function usePopupKit(): PopupKit | null {
  return useKit()?.popup ?? null;
}

/** Un seul observateur pour toute la page : un tableau de 200 lignes ne crée le verre que de ce qu'on approche. */
let observer: IntersectionObserver | null = null;
const seen = new WeakMap<Element, () => void>();
function whenNear(el: Element, show: () => void) {
  observer ??= new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      observer?.unobserve(e.target);
      seen.get(e.target)?.();
    }
  }, { rootMargin: "300px" });
  seen.set(el, show);
  observer.observe(el);
  return () => observer?.unobserve(el);
}

const Asleep = createContext({ closed: false, solid: false });
/** Zone fermée mais gardée dans la page (menu ☰) : son verre n'est ni créé ni dessiné tant qu'elle n'est pas ouverte.
 * Son fond est plein : rien à déformer derrière les boutons, le verre teinté (bien moins coûteux) suffit. */
export function LiquidSleep({ asleep, children }: { asleep: boolean; children: ReactNode }) {
  const [closed, setClosed] = useState(asleep);
  if (!asleep && closed) setClosed(false);
  useEffect(() => {
    if (!asleep) return;
    // Le temps que l'animation de fermeture se termine.
    const t = setTimeout(() => setClosed(true), 450);
    return () => clearTimeout(t);
  }, [asleep]);
  const value = useMemo(() => ({ closed, solid: true }), [closed]);
  return <Asleep.Provider value={value}><div className="contents" data-glass-solid="">{children}</div></Asleep.Provider>;
}

/** À placer en PREMIER enfant d'un élément `data-glass-host` (positionné, `isolate`). */
export function LiquidLayer(props: GlassLayerProps) {
  const loaded = useKit();
  const [near, setNear] = useState(false);
  const probe = useRef<HTMLSpanElement>(null);
  const { closed, solid } = useContext(Asleep);
  useEffect(() => (probe.current ? whenNear(probe.current, () => setNear(true)) : undefined), []);
  if (loaded && near && !closed) return solid ? <loaded.Layer material="tinted" /> : <loaded.Layer {...props} />;
  return <span ref={probe} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />;
}

/** La loupe qui voyage entre les options d'un sélecteur. */
export function LiquidLens(props: GlassLensProps) {
  const loaded = useKit();
  return loaded ? <loaded.Lens {...props} /> : null;
}

/** Verre dépoli des fenêtres : la page se devine derrière, le texte reste lisible. */
const PANE_BASE: GlassOptics = {
  bendMode: "radial", bendDepth: 0.7, bendCurve: 12, frostMix: 1, frostEdge: 1.15, saturation: 1.5, dispersion: 0, magnify: 0,
  light: 0, cursorLight: false, shadow: 0, borderWidth: 0.5,
};
const PANE_LIGHT: GlassOptics = { ...PANE_BASE, tintColor: "#fcfaf4", borderColor: "#0f1e3a", borderAlpha: 0.1 };
const PANE_DARK: GlassOptics = { ...PANE_BASE, tintColor: "#111a2c", borderColor: "#ffffff", borderAlpha: 0.4 };

function subscribeTheme(listener: () => void) {
  const mo = new MutationObserver(listener);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

/** Le verre d'une fenêtre (`.glass-panel` + `data-glass-host` + `data-glass-surface`), en premier enfant. Le fond assombri derrière la
 * fenêtre ferait croire au moteur que la page est sombre : la couleur vient donc du thème du site. */
export function LiquidPane() {
  const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme === "dark", () => false);
  return <LiquidLayer tint={0.94} blur={10} swell={false} optics={dark ? PANE_DARK : PANE_LIGHT} />;
}

/** Bulle de Calia : verre bleu nuit cerclé d'or. */
export const CALIA_OPTICS: GlassOptics = { tintColor: "#14233f", borderColor: "#dcbb62", borderAlpha: 0.75, borderWidth: 1 };
