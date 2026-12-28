import type { BalanceFig, BoxPlotFig, ClockFig, FigTone, FractionFig, GridPaintFig, TapeFig, TrigCircleFig, UrnFig, VennFig } from "@/lib/figures/types";
import { SERIES, close, dot, fill, fitSize, fmt, hash, line, n, niceStep, open, stroke, text, textSize } from "@/lib/figures/svg";

/**
 * Figures « outils » d'EduFig : diagramme en boîte, Venn, fractions, horloge, cercle trigonométrique, quadrillage à
 * colorier, urne, schéma en barres, balance. Même style que les autres figures (couleurs par classes, thème sombre).
 */

const W = { s: 320, m: 440, l: 580 } as const;
type Out = { svg: string; errors: string[] };

/* ───────────── Diagramme en boîte ───────────── */

export function renderBoxPlot(fig: BoxPlotFig): Out {
  const width = W[fig.size ?? "m"], height = fig.label ? 150 : 132;
  const span = fig.max - fig.min || 1;
  const step = fig.step ?? niceStep(span * 1.2, 8);
  const lo = fig.axis?.[0] ?? Math.floor((fig.min - span * 0.08) / step) * step;
  const hi = fig.axis?.[1] ?? Math.ceil((fig.max + span * 0.08) / step) * step;
  const pl = 24, pr = 24;
  const sx = (v: number) => pl + ((v - lo) / (hi - lo || 1)) * (width - pl - pr);
  const cy = 56, bh = 36, ay = 104;
  let out = open(width, height, fig.alt ?? `Diagramme en boîte : minimum ${fmt(fig.min)}, Q1 ${fmt(fig.q1)}, médiane ${fmt(fig.median)}, Q3 ${fmt(fig.q3)}, maximum ${fmt(fig.max)}`);
  out += line(sx(fig.min), cy, sx(fig.q1), cy, "ink", 1.8) + line(sx(fig.q3), cy, sx(fig.max), cy, "ink", 1.8);
  out += line(sx(fig.min), cy - bh / 3, sx(fig.min), cy + bh / 3, "ink", 1.8) + line(sx(fig.max), cy - bh / 3, sx(fig.max), cy + bh / 3, "ink", 1.8);
  out += `<rect x="${n(sx(fig.q1))}" y="${cy - bh / 2}" width="${n(sx(fig.q3) - sx(fig.q1))}" height="${bh}" rx="3" ${fill("accent", 0.18)} ${stroke("ink", 1.8)}/>`;
  out += line(sx(fig.median), cy - bh / 2, sx(fig.median), cy + bh / 2, "accent", 3);
  // Repères au-dessus : Q1, Me, Q3 (les valeurs se lisent sur l'axe).
  out += text(sx(fig.q1), cy - bh / 2 - 10, "Q₁", { size: 11.5, tone: "gray" }) + text(sx(fig.median), cy - bh / 2 - 10, "Me", { size: 11.5, tone: "accent" }) + text(sx(fig.q3), cy - bh / 2 - 10, "Q₃", { size: 11.5, tone: "gray" });
  out += line(pl - 6, ay, width - pr + 6, ay, "ink", 1.4);
  for (let v = lo; v <= hi + 1e-9; v += step) {
    out += line(sx(v), ay - 4, sx(v), ay + 4, "ink", 1.2) + text(sx(v), ay + 15, fmt(v), { size: 10.5, weight: 500, tone: "gray" });
  }
  if (fig.label) out += text(width / 2, height - 12, fig.label, { size: 11.5, italic: true });
  return { svg: out + close(), errors: [] };
}

/* ───────────── Diagramme de Venn ───────────── */

export function renderVenn(fig: VennFig): Out {
  const width = W[fig.size ?? "m"], three = fig.sets.length >= 3;
  const height = Math.round(width * (three ? 0.78 : 0.6));
  const r = (three ? 0.2 : 0.24) * width;
  const cx = width / 2, cy = height / 2 + (three ? 8 : 4);
  const centers = three
    ? [{ x: cx - r * 0.55, y: cy - r * 0.35 }, { x: cx + r * 0.55, y: cy - r * 0.35 }, { x: cx, y: cy + r * 0.55 }]
    : [{ x: cx - r * 0.55, y: cy }, { x: cx + r * 0.55, y: cy }];
  const letters = three ? ["A", "B", "C"] : ["A", "B"];
  const id = "efv" + hash(JSON.stringify(fig));
  let out = open(width, height, fig.alt ?? `Diagramme de Venn : ${fig.sets.join(", ")}`);
  out += `<rect x="10" y="10" width="${width - 20}" height="${height - 20}" rx="10" fill="none" ${stroke("gray", 1.4)}/>`;
  if (fig.universe) out += text(22, 26, fig.universe, { size: 13, weight: 700, anchor: "start", italic: true });
  // Zones coloriées : un masque par zone (dans tel ensemble, hors de tel autre).
  let defs = "";
  (fig.shade ?? []).forEach((key, k) => {
    const inside = key === "out" ? [] : letters.filter((l) => key.toUpperCase().includes(l));
    const outside = letters.filter((l) => !inside.includes(l));
    const mid = `${id}m${k}`;
    let mask = inside.length ? "" : `<rect x="0" y="0" width="${width}" height="${height}" fill="white"/>`;
    if (inside.length) {
      // Intersection : on part de tout blanc et on noircit l'extérieur de chaque ensemble inclus.
      mask += `<rect x="0" y="0" width="${width}" height="${height}" fill="white"/>`;
      inside.forEach((l) => {
        const c = centers[letters.indexOf(l)];
        defs += `<clipPath id="${mid}c${l}"><circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(r)}"/></clipPath>`;
      });
    }
    outside.forEach((l) => { const c = centers[letters.indexOf(l)]; mask += `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(r)}" fill="black"/>`; });
    defs += `<mask id="${mid}">${mask}</mask>`;
    let shape = `<rect x="11" y="11" width="${width - 22}" height="${height - 22}" rx="9" ${fill("accent", 0.28)} mask="url(#${mid})"/>`;
    for (const l of inside) shape = `<g clip-path="url(#${mid}c${l})">${shape}</g>`;
    out += shape;
  });
  if (defs) out = out.replace(/(<rect class="ef-paper"[^>]*\/>)/, `$1<defs>${defs}</defs>`);
  centers.forEach((c, i) => {
    out += `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(r)}" fill="none" ${stroke(i === 0 ? "ink" : i === 1 ? "blue" : "green", 2)}/>`;
  });
  // Noms des ensembles, à l'extérieur de chaque cercle.
  // Noms hors des cercles, en diagonale : jamais sur un trait.
  const out45 = (c: { x: number; y: number }, dx: number, dy: number) => ({ x: c.x + dx * r * 0.74, y: c.y + dy * r * 0.74 });
  const nameAt: { x: number; y: number; anchor: "start" | "end" }[] = three
    ? [{ ...out45(centers[0], -1, -1), anchor: "end" }, { ...out45(centers[1], 1, -1), anchor: "start" }, { ...out45(centers[2], 1, 1), anchor: "start" }]
    : [{ ...out45(centers[0], -1, -1), anchor: "end" }, { ...out45(centers[1], 1, -1), anchor: "start" }];
  fig.sets.forEach((name, i) => {
    const p = nameAt[i];
    if (p) out += text(p.x + (p.anchor === "end" ? -4 : 4), p.y - 6, name, { size: 14, weight: 700, anchor: p.anchor, tone: i === 0 ? "ink" : i === 1 ? "blue" : "green" });
  });
  // Textes des zones.
  const reg = fig.regions ?? {};
  const spot: Record<string, { x: number; y: number }> = three
    ? {
        A: { x: centers[0].x - r * 0.45, y: centers[0].y - r * 0.2 }, B: { x: centers[1].x + r * 0.45, y: centers[1].y - r * 0.2 }, C: { x: centers[2].x, y: centers[2].y + r * 0.5 },
        AB: { x: cx, y: centers[0].y - r * 0.45 }, AC: { x: cx - r * 0.5, y: cy + r * 0.25 }, BC: { x: cx + r * 0.5, y: cy + r * 0.25 }, ABC: { x: cx, y: cy - r * 0.05 },
        out: { x: width - 34, y: height - 26 },
      }
    : { A: { x: centers[0].x - r * 0.45, y: cy }, B: { x: centers[1].x + r * 0.45, y: cy }, AB: { x: cx, y: cy }, out: { x: width - 34, y: height - 26 } };
  for (const [key, value] of Object.entries(reg)) {
    const norm = key === "out" ? "out" : [...key.toUpperCase()].filter((c) => letters.includes(c)).sort().join("");
    const p = spot[norm];
    if (p) out += text(p.x, p.y, value, { size: norm === "out" ? 13 : fitSize(value, r * (norm.length === 1 ? 0.9 : 0.7), 13), weight: 600 });
  }
  return { svg: out + close(), errors: [] };
}

/* ───────────── Fraction ───────────── */

export function renderFraction(fig: FractionFig): Out {
  const width = W[fig.size ?? "m"];
  const tone: FigTone = fig.tone ?? "accent";
  const units = Math.max(1, Math.ceil(fig.shaded / fig.parts));
  const caption = fig.showFraction ? 30 : 0;
  let out = "";
  let height: number;
  if (fig.shape === "disc") {
    const per = Math.min(4, units);
    const r = Math.min(64, (width - 40) / per / 2 - 10);
    height = 2 * r + 36 + caption + (units > 4 ? 2 * r + 20 : 0);
    for (let u = 0; u < units; u++) {
      const col = u % per, row = Math.floor(u / per);
      const cx = width / 2 + (col - (per - 1) / 2) * (2 * r + 20), cy = 18 + r + row * (2 * r + 20);
      for (let k = 0; k < fig.parts; k++) {
        const a0 = -Math.PI / 2 + (2 * Math.PI * k) / fig.parts, a1 = a0 + (2 * Math.PI) / fig.parts;
        const on = u * fig.parts + k < fig.shaded;
        const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
        out += fig.parts === 1
          ? `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" ${on ? fill(tone, 0.75) : 'fill="none"'} ${stroke("ink", 1.6)}/>`
          : `<path d="M ${n(cx)} ${n(cy)} L ${n(p0[0])} ${n(p0[1])} A ${n(r)} ${n(r)} 0 0 1 ${n(p1[0])} ${n(p1[1])} Z" ${on ? fill(tone, 0.75) : 'fill="none"'} ${stroke("ink", 1.4)}/>`;
      }
    }
  } else if (fig.shape === "rect") {
    let rows = 1;
    for (let d = 1; d * d <= fig.parts; d++) if (fig.parts % d === 0) rows = d;
    const cols = fig.parts / rows;
    const cell = Math.min(34, (width - 40) / (cols * Math.min(units, 3) + (Math.min(units, 3) - 1) * 0.6));
    const unitW = cols * cell, unitH = rows * cell;
    height = 24 + Math.ceil(units / 3) * (unitH + 16) + caption;
    for (let u = 0; u < units; u++) {
      const col = u % 3, row = Math.floor(u / 3), perRow = Math.min(units - row * 3, 3);
      const x0 = width / 2 - (perRow * unitW + (perRow - 1) * cell * 0.6) / 2 + col * (unitW + cell * 0.6), y0 = 14 + row * (unitH + 16);
      for (let k = 0; k < fig.parts; k++) {
        const on = u * fig.parts + k < fig.shaded;
        const x = x0 + (k % cols) * cell, y = y0 + Math.floor(k / cols) * cell;
        out += `<rect x="${n(x)}" y="${n(y)}" width="${n(cell)}" height="${n(cell)}" ${on ? fill(tone, 0.75) : 'fill="none"'} ${stroke("ink", 1.3)}/>`;
      }
    }
  } else {
    const bw = width - 48, bh = 38;
    height = 14 + units * (bh + 14) + caption;
    for (let u = 0; u < units; u++) {
      const y = 14 + u * (bh + 14);
      for (let k = 0; k < fig.parts; k++) {
        const on = u * fig.parts + k < fig.shaded;
        out += `<rect x="${n(24 + (k * bw) / fig.parts)}" y="${n(y)}" width="${n(bw / fig.parts)}" height="${bh}" ${on ? fill(tone, 0.75) : 'fill="none"'} ${stroke("ink", 1.4)}/>`;
      }
      out += `<rect x="24" y="${n(y)}" width="${n(bw)}" height="${bh}" rx="2" fill="none" ${stroke("ink", 2)}/>`;
    }
  }
  if (fig.showFraction) out += text(width / 2, height - 16, `${fig.shaded}/${fig.parts}`, { size: 16, weight: 700 });
  return { svg: open(width, height, fig.alt ?? `Fraction : ${fig.shaded} parts coloriées sur ${fig.parts}`) + out + close(), errors: [] };
}

/* ───────────── Horloge ───────────── */

export function renderClock(fig: ClockFig): Out {
  const size = { s: 220, m: 280, l: 340 }[fig.size ?? "m"];
  const c = size / 2, r = size / 2 - 18;
  let out = open(size, size, fig.alt ?? `Horloge : ${Math.floor(fig.hours)} h ${String(Math.round(fig.minutes)).padStart(2, "0")}`);
  out += `<circle cx="${c}" cy="${c}" r="${r}" ${fill("accent", 0.08)} ${stroke("ink", 2.4)}/>`;
  for (let k = 0; k < 60; k++) {
    const a = (k * Math.PI) / 30, major = k % 5 === 0;
    const r1 = r - (major ? 11 : 5);
    out += line(c + r1 * Math.sin(a), c - r1 * Math.cos(a), c + (r - 2) * Math.sin(a), c - (r - 2) * Math.cos(a), "ink", major ? 2 : 1);
  }
  if (fig.numbers !== false) {
    for (let h = 1; h <= 12; h++) {
      const a = (h * Math.PI) / 6, rr = r - 26;
      out += text(c + rr * Math.sin(a), c - rr * Math.cos(a), String(h), { size: size / 17, weight: 700, halo: false });
    }
  }
  const ha = (((fig.hours % 12) + fig.minutes / 60) * Math.PI) / 6, ma = (fig.minutes * Math.PI) / 30;
  // Aiguilles plus courtes que le cercle des chiffres : elles ne les cachent jamais.
  out += line(c, c, c + r * 0.45 * Math.sin(ha), c - r * 0.45 * Math.cos(ha), "ink", 5);
  out += line(c, c, c + r * 0.66 * Math.sin(ma), c - r * 0.66 * Math.cos(ma), "accent", 3.2);
  out += dot(c, c, "ink", 5);
  return { svg: out + close(), errors: [] };
}

/* ───────────── Cercle trigonométrique ───────────── */

const REMARKABLE: [number, string][] = [[0, "0"], [30, "π/6"], [45, "π/4"], [60, "π/3"], [90, "π/2"], [120, "2π/3"], [135, "3π/4"], [150, "5π/6"], [180, "π"], [210, "7π/6"], [225, "5π/4"], [240, "4π/3"], [270, "3π/2"], [300, "5π/3"], [315, "7π/4"], [330, "11π/6"]];

export function renderTrigCircle(fig: TrigCircleFig): Out {
  const size = { s: 280, m: 360, l: 440 }[fig.size ?? "m"];
  const c = size / 2, r = size / 2 - 56;
  const P = (deg: number, rr = r) => ({ x: c + rr * Math.cos((deg * Math.PI) / 180), y: c - rr * Math.sin((deg * Math.PI) / 180) });
  let out = open(size, size, fig.alt ?? "Cercle trigonométrique");
  out += line(16, c, size - 16, c, "gray", 1.3) + line(c, size - 16, c, 16, "gray", 1.3);
  out += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" ${stroke("ink", 2)}/>`;
  out += text(c + r + 10, c + 13, "1", { size: 11, tone: "gray", anchor: "start" }) + text(c - 9, c - r - 9, "1", { size: 11, tone: "gray", anchor: "end" });
  out += text(c - 8, c + 12, "O", { size: 12, weight: 700, anchor: "end" });
  if (fig.remarkable) {
    const placed = new Set(fig.angles.filter((a) => a.label).map((a) => ((Math.round(a.deg) % 360) + 360) % 360));
    for (const [deg, lab] of REMARKABLE) {
      const a = P(deg, r - 4), b = P(deg, r + 4), t = P(deg, r + 20);
      out += line(a.x, a.y, b.x, b.y, "gray", 1.2);
      // Un angle placé avec son propre nom remplace la valeur remarquable au même endroit.
      if (!placed.has(deg)) out += text(t.x, t.y, lab, { size: 10.5, tone: "gray", weight: 500 });
    }
  }
  fig.angles.forEach((ang, i) => {
    const tone: FigTone = ang.tone ?? SERIES[i % SERIES.length];
    const p = P(ang.deg);
    out += line(c, c, p.x, p.y, tone, 1.8);
    // Arc de l'angle orienté depuis l'axe des abscisses.
    // Sens de l'arc : celui de la mesure principale (−π/6 = 330° se lit dans le sens des aiguilles d'une montre).
    const principal = ((((ang.deg + 180) % 360) + 360) % 360) - 180;
    const ar = 22 + i * 6, e = P(ang.deg, ar);
    if (Math.abs(principal) > 0.5) out += `<path d="M ${n(c + ar)} ${n(c)} A ${ar} ${ar} 0 0 ${principal > 0 ? 0 : 1} ${n(e.x)} ${n(e.y)}" fill="none" ${stroke(tone, 1.5)}/>`;
    if (fig.projections) {
      out += line(p.x, p.y, p.x, c, tone, 1.2, true) + line(p.x, p.y, c, p.y, tone, 1.2, true);
      out += dot(p.x, c, tone, 2.8) + dot(c, p.y, tone, 2.8);
    }
    out += dot(p.x, p.y, tone, 4);
    const lab = ang.label ?? `${fmt(ang.deg)}°`;
    if (!fig.remarkable || ang.label) { const t = P(ang.deg, r + 22); out += text(t.x, t.y, lab, { size: 12.5, weight: 700, tone }); }
  });
  return { svg: out + close(), errors: [] };
}

/* ───────────── Quadrillage à colorier ───────────── */

export function renderGridPaint(fig: GridPaintFig): Out {
  const width = W[fig.size ?? "m"];
  const cell = Math.min(30, (width - 40) / fig.cols);
  const height = fig.rows * cell + 40;
  const x0 = (width - fig.cols * cell) / 2, y0 = 20;
  const on = new Set<string>();
  for (const [r, c] of fig.cells ?? []) on.add(`${r}:${c}`);
  if (!fig.cells && fig.count) for (let k = 0; k < Math.min(fig.count, fig.rows * fig.cols); k++) on.add(`${Math.floor(k / fig.cols) + 1}:${(k % fig.cols) + 1}`);
  let out = open(width, height, fig.alt ?? `Quadrillage de ${fig.rows} × ${fig.cols} cases, ${on.size} coloriées`);
  for (let r = 1; r <= fig.rows; r++) for (let c = 1; c <= fig.cols; c++) {
    if (on.has(`${r}:${c}`)) out += `<rect x="${n(x0 + (c - 1) * cell)}" y="${n(y0 + (r - 1) * cell)}" width="${n(cell)}" height="${n(cell)}" ${fill(fig.tone ?? "accent", 0.7)}/>`;
  }
  for (let r = 0; r <= fig.rows; r++) out += line(x0, y0 + r * cell, x0 + fig.cols * cell, y0 + r * cell, "gray", 1);
  for (let c = 0; c <= fig.cols; c++) out += line(x0 + c * cell, y0, x0 + c * cell, y0 + fig.rows * cell, "gray", 1);
  out += `<rect x="${n(x0)}" y="${y0}" width="${n(fig.cols * cell)}" height="${n(fig.rows * cell)}" fill="none" ${stroke("ink", 1.8)}/>`;
  return { svg: out + close(), errors: [] };
}

/* ───────────── Urne ───────────── */

const COLOR_NAMES: Record<FigTone, [string, string]> = {
  red: ["rouge", "rouges"], blue: ["bleue", "bleues"], green: ["verte", "vertes"], accent: ["jaune", "jaunes"], ink: ["noire", "noires"], gray: ["grise", "grises"],
};

export function renderUrn(fig: UrnFig): Out {
  const width = W[fig.size ?? "m"];
  const balls = fig.balls.flatMap((b) => Array.from({ length: b.count }, () => b));
  const perRow = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(balls.length * 1.6))));
  const rows = Math.ceil(balls.length / perRow);
  const br = 14, gap = 5;
  const innerW = perRow * (2 * br + gap) + 16, innerH = rows * (2 * br + gap) + 22;
  const legend = fig.legend !== false;
  const height = innerH + 60 + (legend ? 26 : 0);
  const ux = (width - innerW) / 2, uy = 26;
  let out = open(width, height, fig.alt ?? `Urne : ${fig.balls.map((b) => `${b.count} ${COLOR_NAMES[b.tone][b.count > 1 ? 1 : 0]}`).join(", ")}`);
  // Urne : col étroit, panse arrondie.
  out += `<path d="M ${n(ux + 18)} ${uy} L ${n(ux + 18)} ${uy + 12} Q ${n(ux - 6)} ${uy + 22} ${n(ux - 6)} ${uy + 50} L ${n(ux - 6)} ${n(uy + innerH + 14)} Q ${n(ux - 6)} ${n(uy + innerH + 30)} ${n(ux + 12)} ${n(uy + innerH + 30)} L ${n(ux + innerW - 12)} ${n(uy + innerH + 30)} Q ${n(ux + innerW + 6)} ${n(uy + innerH + 30)} ${n(ux + innerW + 6)} ${n(uy + innerH + 14)} L ${n(ux + innerW + 6)} ${uy + 50} Q ${n(ux + innerW + 6)} ${uy + 22} ${n(ux + innerW - 18)} ${uy + 12} L ${n(ux + innerW - 18)} ${uy}" ${fill("accent", 0.06)} ${stroke("ink", 2)}/>`;
  // Boules empilées depuis le fond.
  balls.forEach((b, k) => {
    const row = Math.floor(k / perRow), col = k % perRow, inRow = Math.min(perRow, balls.length - row * perRow);
    const x = width / 2 + (col - (inRow - 1) / 2) * (2 * br + gap);
    const y = uy + innerH + 14 - br - row * (2 * br + gap);
    out += `<circle cx="${n(x)}" cy="${n(y)}" r="${br}" ${fill(b.tone, 0.85)} ${stroke("ink", 1.2)}/>`;
    if (b.label) out += text(x, y, b.label, { size: 11, weight: 700, tone: b.tone === "accent" || b.tone === "gray" ? "ink" : "ink", halo: true });
  });
  if (legend) {
    const parts = fig.balls.map((b) => `${b.count} ${COLOR_NAMES[b.tone][b.count > 1 ? 1 : 0]}`);
    out += text(width / 2, height - 16, parts.join(" · "), { size: 12, weight: 600, tone: "gray" });
  }
  return { svg: out + close(), errors: [] };
}

/* ───────────── Schéma en barres ───────────── */

export function renderTape(fig: TapeFig): Out {
  const width = W[fig.size ?? "m"];
  const sum = (ps: { value: number }[]) => ps.reduce((t, p) => t + p.value, 0);
  const scale = (width - 48) / Math.max(sum(fig.parts), fig.compare ? sum(fig.compare) : 0);
  const bh = 42;
  const rows = fig.compare ? 2 : 1;
  const height = 20 + rows * (bh + 16) + (fig.total ? 44 : 4);
  let out = open(width, height, fig.alt ?? `Schéma en barres : ${fig.parts.map((p) => p.label).join(", ")}`);
  const bar = (ps: TapeFig["parts"], y: number) => {
    let x = 24;
    ps.forEach((p, i) => {
      const w = p.value * scale;
      const tone = p.tone ?? (i % 2 === 0 ? "accent" : "blue");
      out += `<rect x="${n(x)}" y="${y}" width="${n(w)}" height="${bh}" ${fill(tone, p.label.trim() === "?" ? 0.08 : 0.28)} ${stroke("ink", 1.6)}/>`;
      out += text(x + w / 2, y + bh / 2, p.label, { size: fitSize(p.label, w - 6, 13), weight: 700 });
      x += w;
    });
    return x;
  };
  const end = bar(fig.parts, 18);
  if (fig.compare) bar(fig.compare, 18 + bh + 16);
  if (fig.total) {
    const y = 18 + rows * (bh + 16) - 6;
    out += `<path d="M 24 ${y} Q 24 ${y + 10} ${n(24 + 10)} ${y + 10} L ${n((24 + end) / 2 - 8)} ${y + 10} Q ${n((24 + end) / 2)} ${y + 10} ${n((24 + end) / 2)} ${y + 18} Q ${n((24 + end) / 2)} ${y + 10} ${n((24 + end) / 2 + 8)} ${y + 10} L ${n(end - 10)} ${y + 10} Q ${n(end)} ${y + 10} ${n(end)} ${y}" fill="none" ${stroke("ink", 1.6)}/>`;
    out += text((24 + end) / 2, y + 32, fig.total, { size: 13.5, weight: 700 });
  }
  return { svg: out + close(), errors: [] };
}

/* ───────────── Balance ───────────── */

export function renderBalance(fig: BalanceFig): Out {
  const width = W[fig.size ?? "m"];
  const half = width * 0.3, pw = Math.min(width * 0.36, 160);
  const cx = width / 2, top = 40, hang = 62;
  const rows = (items: string[]) => Math.max(1, Math.ceil(items.length / Math.max(1, Math.floor(pw / 40))));
  const stack = Math.max(rows(fig.left), rows(fig.right));
  const height = top + hang + 34 + (stack - 1) * 30 + 26;
  const tilt = fig.heavier === "left" ? -6 : fig.heavier === "right" ? 6 : 0;
  const rad = (tilt * Math.PI) / 180;
  const L = { x: cx - half * Math.cos(rad), y: top - half * Math.sin(rad) }, R = { x: cx + half * Math.cos(rad), y: top + half * Math.sin(rad) };
  let out = open(width, height, fig.alt ?? `Balance : ${fig.left.join(" + ") || "rien"} d'un côté, ${fig.right.join(" + ") || "rien"} de l'autre`);
  // Pied (derrière), fléau et pivot.
  out += `<path d="M ${n(cx - 40)} ${height - 12} L ${n(cx + 40)} ${height - 12} L ${n(cx + 8)} ${height - 22} L ${n(cx + 5)} ${top} L ${n(cx - 5)} ${top} L ${n(cx - 8)} ${height - 22} Z" ${fill("ink", 0.1)} ${stroke("ink", 1.5)}/>`;
  out += line(L.x, L.y, R.x, R.y, "ink", 4) + dot(cx, top, "accent", 6);
  const plate = (p: { x: number; y: number }, items: string[]) => {
    const py = p.y + hang;
    out += line(p.x, p.y, p.x - pw / 2 + 6, py, "gray", 1.3) + line(p.x, p.y, p.x + pw / 2 - 6, py, "gray", 1.3);
    out += `<path d="M ${n(p.x - pw / 2)} ${n(py)} Q ${n(p.x)} ${n(py + 16)} ${n(p.x + pw / 2)} ${n(py)} Z" ${fill("accent", 0.35)} ${stroke("ink", 1.6)}/>`;
    // Objets posés : petites boîtes côte à côte, empilées si le plateau est plein.
    const perRow = Math.max(1, Math.floor(pw / 40));
    const most = pw / Math.min(perRow, Math.max(items.length, 1)) - 4;
    items.forEach((it, k) => {
      const row = Math.floor(k / perRow), inRow = Math.min(perRow, items.length - row * perRow), col = k % perRow;
      const bw = Math.max(30, Math.min(most, textSize(it, 13).w + 14));
      const x = p.x + (col - (inRow - 1) / 2) * (bw + 4), y = py - 16 - row * 30;
      out += `<rect x="${n(x - bw / 2)}" y="${n(y - 13)}" width="${n(bw)}" height="26" rx="6" ${fill(/^[a-z]$/i.test(it) ? "blue" : "ink", 0.14)} ${stroke("ink", 1.4)}/>`;
      out += text(x, y, it, { size: fitSize(it, bw - 8, 13), weight: 700, halo: false });
    });
  };
  plate(L, fig.left);
  plate(R, fig.right);
  return { svg: out + close(), errors: [] };
}
