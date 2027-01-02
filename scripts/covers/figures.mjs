// Figures des couvertures : SVG au trait doré et crème, dessinées dans un cadre 300 × 110.
const G = "#d9b75c", C = "#f6efdc", F = "rgba(217,183,92,.16)";
const s = (body) => `<svg viewBox="0 0 300 110" width="300" height="110" fill="none" stroke="${C}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" font-family="KaTeX_Math" font-size="19">${body}</svg>`;
const t = (x, y, v, fill = C) => `<text x="${x}" y="${y}" fill="${fill}" stroke="none" text-anchor="middle">${v}</text>`;
const dot = (x, y, fill = G) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${fill}" stroke="none"/>`;
const arrow = (x1, y1, x2, y2, color = C) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d) => `${x2 - 11 * Math.cos(a + d)},${y2 - 11 * Math.sin(a + d)}`;
  return `<path d="M${x1} ${y1}L${x2} ${y2}M${p(0.45)}L${x2},${y2}L${p(-0.45)}" stroke="${color}"/>`;
};
const axes = (ox = 70, oy = 88) => arrow(20, oy, 285, oy) + arrow(ox, 106, ox, 6) + t(ox - 14, oy + 18, "O") + t(280, oy + 20, "x") + t(ox + 14, 16, "y");

export const FIG = {
  rectangle: s(`<rect x="60" y="18" width="150" height="62" fill="${F}"/>${t(135, 102, "a")}${t(232, 56, "b")}`),
  cylindre: s(`<ellipse cx="150" cy="20" rx="46" ry="13" fill="${F}"/><path d="M104 20V88a46 13 0 0 0 92 0V20" fill="${F}"/>${t(218, 60, "h")}<path d="M150 20H196" stroke="${G}"/>${t(172, 16, "r", G)}`),
  cube: s(`<path d="M105 38H175V104H105ZM105 38l30-28h70l-30 28M175 104l30-28V10" fill="${F}"/>${t(222, 52, "a")}`),
  sphere: s(`<circle cx="150" cy="55" r="48" fill="${F}"/><ellipse cx="150" cy="55" rx="48" ry="14" stroke="${G}"/>${dot(150, 55)}<path d="M150 55H198"/>${t(175, 49, "r")}`),
  triangle: s(`<path d="M150 10 220 96H80Z" fill="${F}"/><path d="M150 10V96" stroke="${G}" stroke-dasharray="6 6"/>${t(165, 66, "h", G)}${t(60, 100, "B")}${t(150, 10, "")}`),
  rectangleTri: s(`<path d="M80 12V94H230Z" fill="${F}"/><path d="M80 78h16v16"/>${t(62, 58, "a")}${t(155, 110, "b")}${t(172, 46, "c", G)}`),
  thales: s(`<path d="M150 8 235 102H65Z" fill="${F}"/><path d="M107 55H193" stroke="${G}"/>${dot(107, 55)}${dot(193, 55)}${t(166, 14, "A")}${t(92, 52, "M")}${t(209, 52, "N")}${t(48, 106, "B")}${t(252, 106, "C")}`),
  cercle: s(`<circle cx="150" cy="55" r="48" fill="${F}"/>${dot(150, 55)}<path d="M150 55 190 28" stroke="${G}"/>${t(176, 56, "r", G)}`),
  paralleles: s(`${arrow(70, 35, 230, 35)}${arrow(70, 75, 230, 75)}<path d="M130 100 175 10" stroke="${G}"/>`),
  symetrie: s(`<path d="M60 92 125 20 130 92Z" fill="${F}"/><path d="M240 92 175 20 170 92Z" fill="${F}"/><path d="M150 4V106" stroke="${G}" stroke-dasharray="7 6"/>`),
  translation: s(`<path d="M40 92 75 28l35 64Z" fill="${F}"/><path d="M190 92 225 28l35 64Z" fill="${F}"/>${arrow(122, 60, 178, 60, G)}`),
  rotation: s(`<path d="M70 96h70L105 40Z" fill="${F}"/><path d="M150 96l42-56 25 66Z" fill="${F}"/><path d="M118 28A60 60 0 0 1 186 28" stroke="${G}"/>${arrow(178, 22, 188, 31, G)}`),
  homothetie: s(`<path d="M50 96h44L72 58Z" fill="${F}"/><path d="M150 96h100L200 10Z" fill="${F}"/><path d="M72 58 200 10M94 96H150" stroke="${G}" stroke-dasharray="6 6"/>`),
  droite: s(`${axes()}<path d="M30 100 250 16" stroke="${G}" stroke-width="3"/>`),
  tangente: s(`${axes()}<path d="M40 86C110 86 110 30 170 40s60 20 95-18" /><path d="M100 72 240 16" stroke="${G}" stroke-width="3"/>${dot(162, 40)}`),
  parabole: s(`${axes(150, 78)}<path d="M85 10Q150 142 215 10" stroke="${G}" stroke-width="3"/>`),
  cloche: s(`${arrow(25, 96, 285, 96)}<path d="M30 94C100 94 105 12 150 12s50 82 120 82" fill="${F}" stroke="${G}" stroke-width="3"/><path d="M150 12V96" stroke-dasharray="6 6"/>`),
  histogramme: s(`${[30, 52, 78, 92, 66, 40, 22].map((h, i) => `<rect x="${55 + i * 28}" y="${96 - h}" width="22" height="${h}" fill="${i === 3 ? G : F}"/>`).join("")}<path d="M40 96H262"/>`),
  camembert: s(`<circle cx="150" cy="55" r="48" fill="${F}"/><path d="M150 55V7a48 48 0 0 1 48 48Z" fill="${G}"/>`),
  arbre: s(`<path d="M45 55 120 22M45 55 120 88M120 22 215 8M120 22 215 40M120 88 215 70M120 88 215 102" />${dot(45, 55)}${dot(120, 22)}${dot(120, 88)}${t(74, 28, "p", G)}${t(66, 92, "1−p", G)}${t(238, 14, "A")}${t(238, 108, "B")}`),
  venn: s(`<rect x="55" y="6" width="190" height="98" rx="10"/><circle cx="124" cy="55" r="38" fill="${F}"/><circle cx="176" cy="55" r="38" fill="${F}"/>${t(106, 62, "A")}${t(194, 62, "B")}`),
  droiteGraduee: s(`${arrow(30, 55, 275, 55)}${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${50 + i * 40} 47v16"/>`).join("")}${dot(170, 55)}${t(50, 88, "0")}${t(250, 88, "1")}${t(170, 30, "3/5", G)}`),
  parts: s(`${[0, 1, 2, 3, 4].map((i) => `<rect x="${45 + i * 42}" y="35" width="42" height="42" fill="${i < 3 ? "rgba(217,183,92,.55)" : "none"}"/>`).join("")}`),
  repere: s(`${axes()}<path d="M190 38V88M70 38H190" stroke="${G}" stroke-dasharray="6 6"/>${dot(190, 38)}${t(232, 34, "A(x ; y)")}`),
  milieu: s(`<path d="M50 50H250"/>${dot(50, 50, C)}${dot(250, 50, C)}${dot(150, 50)}<path d="M100 42v16M200 42v16"/>${t(50, 88, "A")}${t(250, 88, "B")}${t(150, 24, "M", G)}`),
  trigo: s(`${arrow(70, 58, 235, 58)}${arrow(150, 108, 150, 4)}<circle cx="150" cy="58" r="46"/><path d="M150 58 188 32" stroke="${G}"/><path d="M188 32V58" stroke="${G}" stroke-dasharray="5 5"/>${dot(188, 32)}${t(170, 55, "θ", G)}`),
  complexe: s(`${axes()}${arrow(70, 88, 195, 30, G)}<path d="M195 30V88M70 30H195" stroke-dasharray="5 6"/>${dot(195, 30)}${t(245, 28, "a + ib")}`),
  vecteurs: s(`${arrow(45, 95, 135, 55, G)}${arrow(135, 55, 250, 22, C)}${arrow(45, 95, 250, 22, "#9db7ee")}${t(76, 60, "u", G)}${t(190, 28, "v")}${t(170, 88, "u + v", "#9db7ee")}`),
  colineaires: s(`${arrow(40, 70, 130, 34, G)}${arrow(100, 100, 260, 36)}${t(72, 40, "u", G)}${t(206, 88, "k u")}`),
  escalier: s(`${[18, 30, 44, 58, 72, 86].map((h, i) => `<rect x="${52 + i * 34}" y="${98 - h}" width="26" height="${h}" fill="${F}"/>`).join("")}<path d="M65 74 235 8" stroke="${G}" stroke-dasharray="6 6"/>`),
  geometrique: s(`${[6, 11, 20, 34, 56, 92].map((h, i) => `<rect x="${52 + i * 34}" y="${100 - h}" width="26" height="${h}" fill="${F}"/>`).join("")}<path d="M65 92C150 86 200 60 235 6" stroke="${G}"/>`),
  plan: s(`<path d="M40 88 110 30H265L195 88Z" fill="${F}"/>${arrow(95, 95, 220, 12, G)}${dot(158, 53)}${t(238, 20, "d", G)}${t(228, 55, "P")}`),
  flux: s(`<rect x="115" y="4" width="70" height="24" rx="8" fill="${F}"/><path d="M150 28v12M150 40 185 60 150 80 115 60ZM115 60H75v20M185 60h40v20"/><rect x="45" y="80" width="60" height="24" rx="8" fill="${F}"/><rect x="195" y="80" width="60" height="24" rx="8" fill="${F}"/>`),
  facteurs: s(`<path d="M150 20 100 55M150 20 200 55M100 55 72 90M100 55 128 90M200 55 172 90M200 55 228 90"/>${[[150, 20, "60"], [100, 55, "6"], [200, 55, "10"], [72, 90, "2"], [128, 90, "3"], [172, 90, "2"], [228, 90, "5"]].map(([x, y, v]) => `<circle cx="${x}" cy="${y}" r="15" fill="#15284c" stroke="${G}"/>${t(x, +y + 7, v)}`).join("")}`),
};
