/**
 * Mouvement d'origine de la cloche : celui du « grow » de Liquid Glass UI (réglages MENU de liquid-glass/engine.ts). Une seule goutte de verre
 * quitte le bouton, est lancée un peu plus loin que le panneau, puis revient. Les ressorts sont calculés d'avance, image par image, et
 * rendus en `transform` / `opacity` : la puce graphique joue le film toute seule, sans redessiner de verre.
 */

// Recopié du moteur plutôt qu'importé : la cloche est sur toutes les pages, le moteur (gros) se charge après l'affichage.
const MENU = {
  open: 0.94, openBounce: 0.18, close: 0.56, closeBounce: 0.1,
  reach: 0.43, reachBounce: 0.47, size: 0.33, sizeBounce: 0,
  reachAcross: 0.54, reachAcrossBounce: 0.28, sizeAcross: 0.58, sizeAcrossBounce: 0.2,
  round: 0.5, roundFrom: 0.55, roundUntil: 0.85, labelFrom: 0.01, labelTo: 0.12,
  contentFrom: 0.3, contentTo: 0.7, closeFade: 0.12, contentZoom: 0.22, contentZoomFrom: 0.45, frostFrom: 0, frostTo: 0.3,
};

interface Spring { x: number; v: number }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Avance un ressort de `dt` secondes (solution exacte) ; `false` une fois posé. */
function stepSpring(s: Spring, target: number, { omega, zeta }: { omega: number; zeta: number }, dt: number): boolean {
  const d = s.x - target;
  if (zeta > 0.9995) {
    const b = s.v + omega * d;
    const e = Math.exp(-omega * dt);
    s.x = target + (d + b * dt) * e;
    s.v = (s.v - omega * b * dt) * e;
  } else {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const b = (s.v + zeta * omega * d) / wd;
    const e = Math.exp(-zeta * omega * dt);
    const x = (d * Math.cos(wd * dt) + b * Math.sin(wd * dt)) * e;
    s.v = e * wd * (b * Math.cos(wd * dt) - d * Math.sin(wd * dt)) - zeta * omega * x;
    s.x = target + x;
  }
  return Math.abs(s.x - target) > 2e-3 || Math.abs(s.v) > 0.02;
}

export interface Box { x: number; y: number; w: number; h: number }
export type Springs = Record<"pace" | "edgeY" | "sizeY" | "edgeX" | "sizeX", Spring> & { text: number };

const STEP = 1 / 60;
export const PANEL_RADIUS = 24;

export const springsAt = (x: number): Springs => ({
  pace: { x, v: 0 }, edgeY: { x, v: 0 }, sizeY: { x, v: 0 }, edgeX: { x, v: 0 }, sizeX: { x, v: 0 }, text: x,
});

const spring = (period: number, bounce: number) => ({ omega: (2 * Math.PI) / period, zeta: 1 - bounce });

/** Les images du mouvement, une tous les 1/60 s, depuis l'état `from` (repos ou milieu d'un autre mouvement). */
export function simulate(from: Springs, open: boolean): Springs[] {
  let s = structuredClone(from);
  const frames = [structuredClone(s)];
  const goal = open ? 1 : 0;
  const close = spring(MENU.close, MENU.closeBounce);
  for (let i = 0; i < 90; i++) {
    s = structuredClone(s);
    let moving = stepSpring(s.pace, goal, open ? spring(MENU.open, MENU.openBounce) : close, STEP);
    moving = stepSpring(s.edgeY, goal, open ? spring(MENU.reach, MENU.reachBounce) : close, STEP) || moving;
    moving = stepSpring(s.sizeY, goal, open ? spring(MENU.size, MENU.sizeBounce) : close, STEP) || moving;
    moving = stepSpring(s.edgeX, goal, open ? spring(MENU.reachAcross, MENU.reachAcrossBounce) : close, STEP) || moving;
    moving = stepSpring(s.sizeX, goal, open ? spring(MENU.sizeAcross, MENU.sizeAcrossBounce) : close, STEP) || moving;
    const shown = smooth(MENU.contentFrom, MENU.contentTo, clamp(s.pace.x));
    s.text = open ? shown : Math.min(shown, Math.max(0, s.text - STEP / MENU.closeFade));
    const landed = !open && s.pace.x <= 0.012 && Math.abs(s.pace.v) <= 0.15;
    if (!moving || landed) break;
    frames.push(s);
  }
  frames.push(open ? springsAt(1) : springsAt(0));
  return frames;
}

/** La goutte à cet instant, dans le repère du panneau : `button` y est la place du bouton. */
export function dropAt(s: Springs, button: Box, panel: { w: number; h: number }) {
  const axis = (c0: number, h0: number, c1: number, h1: number, edge: number, size: number) => {
    const dh = h1 - h0;
    const w = clamp(Math.abs(c1 - c0) / Math.max(Math.abs(dh), 1));
    const q = lerp(edge, size, w);
    return { half: Math.max(h0 + dh * q, 0.5), mid: c0 + (c1 - c0) * edge + w * Math.sign(c1 - c0) * dh * (edge - q) };
  };
  const X = axis(button.x + button.w / 2, button.w / 2, panel.w / 2, panel.w / 2, s.edgeX.x, s.sizeX.x);
  const Y = axis(button.y + button.h / 2, button.h / 2, panel.h / 2, panel.h / 2, s.edgeY.x, s.sizeY.x);
  const half = Math.min(X.half, Y.half);
  const far = clamp(s.pace.x);
  const own = lerp(Math.min(button.w, button.h) / 2, Math.min(PANEL_RADIUS, half), far);
  const round = Math.min(half, Math.max(own, 2 * MENU.round * half));
  const r = Math.min(half, lerp(own, round, 1 - smooth(MENU.roundFrom, MENU.roundUntil, far)));
  return { x: X.mid - X.half, y: Y.mid - Y.half, w: 2 * X.half, h: 2 * Y.half, r };
}

const px = (v: number) => `${v.toFixed(2)}px`;

/**
 * Le film de chaque pièce. Quatre fenêtres carrées de côté `side`, emboîtées, chacune arrondie d'un seul coin, sont posées sur les quatre
 * coins de la goutte : ce qui reste visible est la goutte, au pixel près, sans découpe recalculée ni flou.
 */
export function film(frames: Springs[], button: Box, panel: { w: number; h: number }) {
  const drops = frames.map((s) => dropAt(s, button, panel));
  const side = Math.ceil(Math.max(...drops.map((d) => (Math.max(d.w, d.h) * PANEL_RADIUS) / Math.max(d.r, 1)))) + 2;
  const corners: Keyframe[][] = [[], [], [], []];
  const sheet: Keyframe[] = [];
  const shade: Keyframe[] = [];
  const body: Keyframe[] = [];
  const button_: Keyframe[] = [];
  drops.forEach((d, i) => {
    const s = frames[i];
    const k = Math.max(d.r, 1) / PANEL_RADIUS;
    const L = d.x, T = d.y, R = d.x + d.w - side * k, B = d.y + d.h - side * k;
    // Haut gauche, haut droit, bas droit, bas gauche ; chacune est placée dans la précédente, déjà à l'échelle k.
    const at = [[L, T], [R, T], [R, B], [L, B]];
    // Le verre clair du bouton devient celui du panneau en tout début de course.
    const seen = smooth(MENU.frostFrom, MENU.frostTo, clamp(s.pace.x));
    corners[0].push({ transform: `translate(${px(L)}, ${px(T)}) scale(${k.toFixed(5)})`, opacity: lerp(0.15, 1, seen) });
    for (let c = 1; c < 4; c++) corners[c].push({ transform: `translate(${px((at[c][0] - at[c - 1][0]) / k)}, ${px((at[c][1] - at[c - 1][1]) / k)})` });
    sheet.push({ transform: `scale(${(1 / k).toFixed(5)}) translate(${px(-L)}, ${px(-B)})` });
    shade.push({ transform: `translate(${px(d.x)}, ${px(d.y)}) scale(${(d.w / panel.w).toFixed(5)}, ${(d.h / panel.h).toFixed(5)})`, opacity: seen });
    const far = clamp((s.pace.x - MENU.contentZoomFrom) / (1 - MENU.contentZoomFrom));
    body.push({ transform: `scale(${(1 + MENU.contentZoom * (1 - far) ** 1.5).toFixed(4)})`, opacity: s.text });
    button_.push({ opacity: 1 - smooth(MENU.labelFrom, MENU.labelTo, clamp(s.pace.x)) });
  });
  return { side, duration: (frames.length - 1) * STEP * 1000, corners, sheet, shade, body, button: button_ };
}
