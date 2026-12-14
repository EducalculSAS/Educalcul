import type { FigTone, GeoItem, GeometryFig } from "@/lib/figures/types";
import { angleAt, buildGeometry, dist, fmtNum, type GeoScene, type Vec } from "@/lib/figures/build";
import { DASH, arrowHead, close, dot, fill, line, n, open, stroke, text } from "@/lib/figures/svg";

const WIDTH = { s: 300, m: 420, l: 560 } as const;
const MAX_H = { s: 240, m: 320, l: 420 } as const;
const PAD = 38;

type Screen = (p: Vec) => Vec;

function unit(v: Vec): Vec {
  const l = Math.hypot(v.x, v.y);
  return l < 1e-9 ? { x: 0, y: 0 } : { x: v.x / l, y: v.y / l };
}

/** Encombrement approximatif d'un texte (police du site, chiffres et capitales). */
export function textSize(t: string, size: number): { w: number; h: number } {
  const chars = [...t].length;
  return { w: Math.max(size * 0.7, chars * size * 0.6), h: size * 1.15 };
}

/** Le segment [pq] touche-t-il le rectangle (agrandi de `m`) ? */
function segmentHitsBox(p: Vec, q: Vec, b: { x: number; y: number; w: number; h: number }, m: number): boolean {
  const x0 = b.x - m, y0 = b.y - m, x1 = b.x + b.w + m, y1 = b.y + b.h + m;
  let t0 = 0, t1 = 1;
  const dx = q.x - p.x, dy = q.y - p.y;
  for (const [pp, qq] of [[-dx, p.x - x0], [dx, x1 - p.x], [-dy, p.y - y0], [dy, y1 - p.y]] as [number, number][]) {
    if (Math.abs(pp) < 1e-12) { if (qq < 0) return false; continue; }
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t0 <= t1;
}

/** Points liés à chaque point par un trait dessiné : sert à écarter son nom des traits. */
function neighbours(items: GeoItem[]): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    if (!m.has(a)) m.set(a, new Set());
    if (!m.has(b)) m.set(b, new Set());
    m.get(a)!.add(b);
    m.get(b)!.add(a);
  };
  for (const it of items) {
    if (it.type === "polygon") it.points.forEach((p, i) => link(p, it.points[(i + 1) % it.points.length]));
    else if (it.type === "segment" || it.type === "vector") link(it.from, it.to);
    else if (it.type === "line") link(it.through[0], it.through[1]);
    else if (it.type === "ray") link(it.from, it.through);
  }
  return m;
}

/** Prolonge la droite (ab) jusqu'aux bords du cadre. */
function extend(a: Vec, b: Vec, w: number, h: number, both = true): [Vec, Vec] {
  const d = unit({ x: b.x - a.x, y: b.y - a.y });
  const far = w + h;
  const start = both ? { x: a.x - d.x * far, y: a.y - d.y * far } : a;
  const end = { x: a.x + d.x * far, y: a.y + d.y * far };
  // Découpe au rectangle [6, w-6] × [6, h-6] (Liang–Barsky).
  let t0 = 0, t1 = 1;
  const dx = end.x - start.x, dy = end.y - start.y;
  const clip = (p: number, q: number) => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  const m = 6;
  if (clip(-dx, start.x - m) && clip(dx, w - m - start.x) && clip(-dy, start.y - m) && clip(dy, h - m - start.y)) {
    return [{ x: start.x + dx * t0, y: start.y + dy * t0 }, { x: start.x + dx * t1, y: start.y + dy * t1 }];
  }
  return [a, b];
}

export function renderGeometry(fig: GeometryFig): { svg: string; errors: string[]; scene: GeoScene } {
  const scene = buildGeometry(fig);
  const items: GeoItem[] = [...scene.autoItems, ...(fig.items ?? [])];
  const size = fig.size ?? "m";
  const pts = scene.points;
  const unitLabel = fig.unit ?? "cm";

  // Cadre : tous les points et cercles, à l'échelle.
  const xs: number[] = [], ys: number[] = [];
  pts.forEach((p) => { xs.push(p.x); ys.push(p.y); });
  for (const c of scene.circles) {
    const p = pts.get(c.center);
    if (p) { xs.push(p.x - c.r, p.x + c.r); ys.push(p.y - c.r, p.y + c.r); }
  }
  for (const it of items) {
    if (it.type === "circle") {
      const p = pts.get(it.center);
      const r = it.radius ?? (it.through && pts.get(it.through) && p ? dist(p, pts.get(it.through)!) : 0);
      if (p && r) { xs.push(p.x - r, p.x + r); ys.push(p.y - r, p.y + r); }
    }
  }
  if (xs.length === 0) { xs.push(0, 1); ys.push(0, 1); }
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 1e-6), spanY = Math.max(maxY - minY, 1e-6);
  const W = WIDTH[size];
  const s = Math.min((W - 2 * PAD) / spanX, (MAX_H[size] - 2 * PAD) / spanY);
  const H = Math.max(150, spanY * s + 2 * PAD);
  const offX = (W - spanX * s) / 2, offY = (H - spanY * s) / 2;
  const S: Screen = (p) => ({ x: offX + (p.x - minX) * s, y: H - offY - (p.y - minY) * s });
  const P = (name: string) => { const p = pts.get(name); return p ? S(p) : null; };
  const all = [...pts.values()].map(S);
  const center = all.reduce((a, p) => ({ x: a.x + p.x / all.length, y: a.y + p.y / all.length }), { x: 0, y: 0 });

  const alt = fig.alt ?? `Figure : ${[...pts.keys()].join(", ")}`;
  const layers = { fill: "", grid: "", stroke: "", marks: "", dots: "", labels: "" };
  const errors = [...scene.errors];
  if (pts.size === 0) return { svg: "", errors: errors.length ? errors : ["La figure ne contient aucun point."], scene };

  // Points cités dans les éléments mais jamais construits : signalés (avant, l'élément disparaissait sans un mot).
  const unknown = new Set<string>();
  const cited = (it: GeoItem): string[] => {
    switch (it.type) {
      case "polygon": return it.points;
      case "segment": case "vector": return [it.from, it.to];
      case "line": return it.through;
      case "ray": return [it.from, it.through];
      case "circle": return [it.center, ...(it.through ? [it.through] : [])];
      case "angle": case "right": return it.points;
      case "equal": return it.segments.flat();
      case "points": return it.names;
      case "text": return [it.at];
    }
  };
  for (const it of fig.items ?? []) for (const name of cited(it)) if (!pts.has(name)) unknown.add(name);
  if (unknown.size) errors.push(`${unknown.size > 1 ? "Points inconnus" : "Point inconnu"} : ${[...unknown].join(", ")}. Construis-${unknown.size > 1 ? "les" : "le"} dans « steps » (point, milieu, image…) avant de ${unknown.size > 1 ? "les " : "l'"}utiliser.`);

  /** Traits déjà dessinés (écran) : les étiquettes s'en écartent. */
  const obstacles: [Vec, Vec][] = [];
  const rings: { c: Vec; r: number }[] = [];
  const filled = new Set<string>();

  if (fig.grid && s >= 12) {
    let g = "";
    for (let x = Math.ceil(minX - offX / s); x <= maxX + offX / s; x++) { const X = S({ x, y: 0 }).x; g += `<line x1="${n(X)}" y1="0" x2="${n(X)}" y2="${n(H)}" class="ef-grid" stroke="#e8ebf1" stroke-width="1"/>`; }
    for (let y = Math.ceil(minY - offY / s); y <= maxY + offY / s; y++) { const Y = S({ x: 0, y }).y; g += `<line x1="0" y1="${n(Y)}" x2="${n(W)}" y2="${n(Y)}" class="ef-grid" stroke="#e8ebf1" stroke-width="1"/>`; }
    layers.grid = g;
  }

  /** Étiquettes à placer à la fin, sans chevauchement : chacune a des positions de repli, essayées dans l'ordre. */
  const pending: { candidates: Vec[]; text: string; tone: FigTone; size: number; weight: number; priority: number }[] = [];
  const labelSegment = (a: Vec, b: Vec, lab: string, tone: FigTone = "ink") => {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const d = unit({ x: b.x - a.x, y: b.y - a.y });
    let nrm = unit({ x: -(b.y - a.y), y: b.x - a.x });
    if ((mid.x - center.x) * nrm.x + (mid.y - center.y) * nrm.y < 0) nrm = { x: -nrm.x, y: -nrm.y };
    // Écart = demi-encombrement du texte dans la direction de la normale + une marge : le texte ne touche jamais le trait.
    const { w, h } = textSize(lab, 12.5);
    const k = 5 + Math.abs(nrm.x) * (w / 2) + Math.abs(nrm.y) * (h / 2);
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const slide = Math.min(len / 4, 26);
    const at = (kk: number, t: number) => ({ x: mid.x + nrm.x * kk + d.x * t, y: mid.y + nrm.y * kk + d.y * t });
    pending.push({ candidates: [at(k, 0), at(k, slide), at(k, -slide), at(-k, 0), at(-k, slide), at(-k, -slide), at(k + 12, 0), at(-k - 12, 0)], text: lab, tone, size: 12.5, weight: 600, priority: 2 });
  };
  const lengthText = (a: string, b: string, label: string | boolean | undefined) => {
    if (label === true) {
      const pa = pts.get(a), pb = pts.get(b);
      if (scene.scaleFree) return "";
      return pa && pb ? `${fmtNum(dist(pa, pb))}${unitLabel ? " " + unitLabel : ""}` : "";
    }
    return typeof label === "string" ? label : "";
  };

  const vertices = new Set<string>();
  for (const it of items) {
    const tone = ("tone" in it && it.tone) || "ink";
    switch (it.type) {
      case "polygon": {
        const ps = it.points.map(P).filter(Boolean) as Vec[];
        if (ps.length < 2) break;
        it.points.forEach((p) => vertices.add(p));
        ps.forEach((p, i) => obstacles.push([p, ps[(i + 1) % ps.length]]));
        const d = ps.map((p) => `${n(p.x)},${n(p.y)}`).join(" ");
        const key = [...it.points].sort().join("|");
        // Un même polygone n'est teinté qu'une fois (sinon deux couches donnaient un gris sombre).
        if (it.fill !== false && !filled.has(key)) layers.fill += `<polygon points="${d}" ${fill(tone, 0.07)} stroke="none"/>`;
        filled.add(key);
        layers.stroke += `<polygon points="${d}" fill="none" ${stroke(tone)}${it.dashed ? " " + DASH : ""}/>`;
        break;
      }
      case "segment": {
        const a = P(it.from), b = P(it.to);
        if (!a || !b) break;
        layers.stroke += line(a.x, a.y, b.x, b.y, tone, 1.8, it.dashed);
        obstacles.push([a, b]);
        const lab = lengthText(it.from, it.to, it.label);
        if (lab) labelSegment(a, b, lab, tone);
        break;
      }
      case "line":
      case "ray": {
        const a = P(it.type === "line" ? it.through[0] : it.from), b = P(it.type === "line" ? it.through[1] : it.through);
        if (!a || !b) break;
        const [p, q] = extend(a, b, W, H, it.type === "line");
        layers.stroke += line(p.x, p.y, q.x, q.y, tone, 1.5, it.dashed);
        obstacles.push([p, q]);
        if (it.type === "line" && it.label) {
          // Le nom de la droite près de son extrémité, toujours à l'intérieur du cadre.
          const d = unit({ x: q.x - p.x, y: q.y - p.y });
          const lx = Math.min(W - 18, Math.max(18, q.x - d.x * 22 + 12)), ly = Math.min(H - 14, Math.max(14, q.y - d.y * 22));
          layers.labels += text(lx, ly, it.label, { tone, italic: true, anchor: "start" });
        }
        break;
      }
      case "vector": {
        const a = P(it.from), b = P(it.to);
        if (!a || !b) break;
        layers.stroke += line(a.x, a.y, b.x, b.y, tone, 1.8) + arrowHead(b.x, b.y, a.x, a.y, tone);
        obstacles.push([a, b]);
        if (it.label) labelSegment(a, b, it.label, tone);
        break;
      }
      case "circle": {
        const c = P(it.center);
        const pc = pts.get(it.center);
        const r = it.radius ?? (it.through && pts.get(it.through) && pc ? dist(pc, pts.get(it.through)!) : 0);
        if (!c || !r) break;
        layers.stroke += `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(r * s)}" ${it.fill ? fill(tone, 0.07) : 'fill="none"'} ${stroke(tone)}${it.dashed ? " " + DASH : ""}/>`;
        rings.push({ c, r: r * s });
        break;
      }
      case "angle": {
        const [pa, pb, pc] = it.points;
        const a = P(pa), b = P(pb), c = P(pc);
        if (!a || !b || !c) break;
        const r0 = 20;
        const a1 = Math.atan2(a.y - b.y, a.x - b.x), a2 = Math.atan2(c.y - b.y, c.x - b.x);
        let delta = a2 - a1;
        while (delta > Math.PI) delta -= 2 * Math.PI;
        while (delta < -Math.PI) delta += 2 * Math.PI;
        const sweep = delta > 0 ? 1 : 0;
        for (let k = 0; k < (it.marks ?? 1); k++) {
          const r = r0 + k * 4;
          const p1 = { x: b.x + r * Math.cos(a1), y: b.y + r * Math.sin(a1) };
          const p2 = { x: b.x + r * Math.cos(a1 + delta), y: b.y + r * Math.sin(a1 + delta) };
          layers.marks += `<path d="M ${n(p1.x)} ${n(p1.y)} A ${r} ${r} 0 0 ${sweep} ${n(p2.x)} ${n(p2.y)}" fill="none" ${stroke(tone === "ink" ? "accent" : tone, 1.6)}/>`;
          // L'arc est un obstacle pour les étiquettes (approximé par ses cordes).
          for (let q = 0; q < 6; q++) {
            const t0 = a1 + (delta * q) / 6, t1 = a1 + (delta * (q + 1)) / 6;
            obstacles.push([{ x: b.x + r * Math.cos(t0), y: b.y + r * Math.sin(t0) }, { x: b.x + r * Math.cos(t1), y: b.y + r * Math.sin(t1) }]);
          }
        }
        const real = angleAt(pts.get(pa)!, pts.get(pb)!, pts.get(pc)!);
        const lab = it.label === true ? `${fmtNum(real, 1)}°` : typeof it.label === "string" ? it.label : "";
        // Un angle écrit « 55° » doit mesurer 55° sur la figure (à l'échelle) : sinon on le signale.
        const written = typeof it.label === "string" ? /^\s*(\d+(?:[.,]\d+)?)\s*°\s*$/.exec(it.label) : null;
        if (written && Math.abs(Number(written[1].replace(",", ".")) - real) > 1.5) {
          errors.push(`L'angle ${pa}${pb}${pc} est marqué ${written[0].trim()} mais mesure ${fmtNum(real, 1)}° sur la figure.`);
        }
        if (lab) {
          const mid = a1 + delta / 2;
          const rr = r0 + (it.marks ?? 1) * 4 + 14;
          pending.push({ candidates: [rr, rr + 10, rr + 20].map((r) => ({ x: b.x + r * Math.cos(mid), y: b.y + r * Math.sin(mid) })), text: lab, tone: tone === "ink" ? "accent" : tone, size: 12, weight: 600, priority: 3 });
        }
        break;
      }
      case "right": {
        const [pa, pb, pc] = it.points;
        const a = P(pa), b = P(pb), c = P(pc);
        if (!a || !b || !c) break;
        const u = unit({ x: a.x - b.x, y: a.y - b.y }), v = unit({ x: c.x - b.x, y: c.y - b.y });
        const k = 11;
        layers.marks += `<path d="M ${n(b.x + u.x * k)} ${n(b.y + u.y * k)} L ${n(b.x + (u.x + v.x) * k)} ${n(b.y + (u.y + v.y) * k)} L ${n(b.x + v.x * k)} ${n(b.y + v.y * k)}" fill="none" ${stroke("ink", 1.4)}/>`;
        break;
      }
      case "equal": {
        for (const [pa, pb] of it.segments) {
          const a = P(pa), b = P(pb);
          if (!a || !b) continue;
          const d = unit({ x: b.x - a.x, y: b.y - a.y });
          const nr = { x: -d.y, y: d.x };
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const count = it.marks ?? 1;
          for (let k = 0; k < count; k++) {
            const off = (k - (count - 1) / 2) * 4;
            const cx = mid.x + d.x * off, cy = mid.y + d.y * off;
            layers.marks += line(cx - nr.x * 5 - d.x * 2, cy - nr.y * 5 - d.y * 2, cx + nr.x * 5 + d.x * 2, cy + nr.y * 5 + d.y * 2, "accent", 1.6);
          }
        }
        break;
      }
      case "points":
        for (const name of it.names) { const p = P(name); if (p) layers.dots += dot(p.x, p.y, tone); }
        break;
      case "text": {
        const p = P(it.at);
        if (p) layers.labels += text(p.x + (it.dx ?? 0), p.y - (it.dy ?? 0), it.text, { tone });
        break;
      }
    }
  }

  // Cercles construits.
  for (const c of scene.circles) {
    if (!c.draw) continue;
    const p = P(c.center);
    if (p) { layers.stroke = `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(c.r * s)}" fill="none" ${stroke("ink")}/>` + layers.stroke; rings.push({ c: p, r: c.r * s }); }
  }

  // Noms des points, écartés des traits qui y arrivent.
  const nb = neighbours(items);
  const hidden = new Set(fig.hideLabels ?? []);
  const circleCenters = new Set(scene.circles.map((c) => c.center));
  pts.forEach((raw, name) => {
    if (hidden.has(name)) return;
    const p = S(raw);
    let away = { x: 0, y: 0 };
    nb.get(name)?.forEach((other) => {
      const q = P(other);
      if (q) { const u = unit({ x: p.x - q.x, y: p.y - q.y }); away = { x: away.x + u.x, y: away.y + u.y }; }
    });
    if (Math.hypot(away.x, away.y) < 0.3) away = { x: p.x - center.x, y: p.y - center.y };
    if (Math.hypot(away.x, away.y) < 0.3) away = { x: 0.6, y: -1 };
    const u = unit(away);
    if (!vertices.has(name)) layers.dots += circleCenters.has(name)
      ? `<path d="M ${n(p.x - 4)} ${n(p.y - 4)} L ${n(p.x + 4)} ${n(p.y + 4)} M ${n(p.x - 4)} ${n(p.y + 4)} L ${n(p.x + 4)} ${n(p.y - 4)}" ${stroke("ink", 1.5)}/>`
      : dot(p.x, p.y);
    const rot = (v: Vec, a: number) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });
    const { w, h } = textSize(name, 14);
    const at = (a: number, extra = 0) => { const r = rot(u, a); return { x: p.x + r.x * (6 + extra + Math.abs(r.x) * w / 2 + Math.abs(r.y) * h / 2), y: p.y + r.y * (6 + extra + Math.abs(r.x) * w / 2 + Math.abs(r.y) * h / 2) }; };
    pending.push({ candidates: [at(0), at(0.5), at(-0.5), at(1), at(-1), at(1.6), at(-1.6), at(2.4), at(-2.4), at(0, 8)], text: name, tone: "ink", size: 14, weight: 700, priority: 1 });
  });

  // Placement : les noms de points d'abord, puis les longueurs, puis les angles ; chacun prend la première place libre.
  type Box = { x: number; y: number; w: number; h: number };
  const boxes: Box[] = [];
  const boxOf = (c: Vec, t: string, size: number): Box => { const { w, h } = textSize(t, size); return { x: c.x - w / 2, y: c.y - h / 2, w, h }; };
  const hitsLabel = (b: Box) => boxes.some((o) => b.x < o.x + o.w + 2 && o.x < b.x + b.w + 2 && b.y < o.y + o.h + 1 && o.y < b.y + b.h + 1);
  const hitsDrawing = (b: Box) =>
    obstacles.some(([p, q]) => segmentHitsBox(p, q, b, 1.5)) ||
    rings.some(({ c, r }) => { const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h)); const near = Math.hypot(nx - c.x, ny - c.y); const far = Math.max(...[[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]) => Math.hypot(x - c.x, y - c.y))); return near <= r + 1.5 && far >= r - 1.5; });
  for (const lab of pending.sort((a, b) => a.priority - b.priority)) {
    const free = (c: Vec) => { const b = boxOf(c, lab.text, lab.size); return !hitsLabel(b) && !hitsDrawing(b); };
    // D'abord une place libre (ni étiquette ni trait), sinon au moins sans autre étiquette, sinon la première.
    const spot = lab.candidates.find(free) ?? lab.candidates.find((c) => !hitsLabel(boxOf(c, lab.text, lab.size))) ?? lab.candidates[0];
    boxes.push(boxOf(spot, lab.text, lab.size));
    layers.labels += text(spot.x, spot.y, lab.text, { tone: lab.tone, size: lab.size, weight: lab.weight });
  }

  // Le cadre s'agrandit pour qu'aucune étiquette ne soit coupée au bord.
  let vx = 0, vy = 0, vw = W, vh = H;
  for (const b of boxes) {
    if (b.x - 4 < vx) { vw += vx - (b.x - 4); vx = b.x - 4; }
    if (b.y - 4 < vy) { vh += vy - (b.y - 4); vy = b.y - 4; }
    if (b.x + b.w + 4 > vx + vw) vw = b.x + b.w + 4 - vx;
    if (b.y + b.h + 4 > vy + vh) vh = b.y + b.h + 4 - vy;
  }
  // Repère écran publié pour les figures manipulables (conversion exacte pointeur → coordonnées).
  const frame = `data-ef-frame="${[minX, minY, s, offX, offY, H].map((v) => Math.round(v * 1000) / 1000).join(" ")}" `;
  let head = open(W, H, alt).replace("<svg ", `<svg ${frame}`);
  if (vx !== 0 || vy !== 0 || vw !== W || vh !== H) {
    head = head
      .replace(`viewBox="0 0 ${n(W)} ${n(H)}"`, `viewBox="${n(vx)} ${n(vy)} ${n(vw)} ${n(vh)}"`)
      .replace(`x="0" y="0" width="${n(W)}" height="${n(H)}"`, `x="${n(vx)}" y="${n(vy)}" width="${n(vw)}" height="${n(vh)}"`);
  }
  const svg = head + layers.grid + layers.fill + layers.stroke + layers.marks + layers.dots + layers.labels + close();
  return { svg, errors, scene };
}
