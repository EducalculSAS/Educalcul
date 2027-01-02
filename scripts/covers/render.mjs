// Refait les couvertures de cours : FONTS=<dossier avec cinzel/ et inter/ de @fontsource> node scripts/covers/render.mjs <sortie>
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { COVERS } from "./covers.mjs";
import { FIG } from "./figures.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const katex = require("katex");
const sharp = require("sharp");

const root = path.resolve(import.meta.dirname, "../..");
const out = path.resolve(process.argv[2] ?? "covers-out");
const fonts = path.resolve(process.env.FONTS ?? "fonts");
mkdirSync(out, { recursive: true });

const face = (family, dir, name, weight) =>
  `@font-face{font-family:${family};font-weight:${weight};src:url("file://${fonts}/${dir}/files/${name}-latin-${weight}-normal.woff2")}`;
const logo = `data:image/png;base64,${readFileSync(path.join(root, "public/logo.png")).toString("base64")}`;

const CSS = `
${face("Cinzel", "cinzel", "cinzel", 700)}${face("Inter", "inter", "inter", 600)}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:720px;overflow:hidden;color:#f6efdc;font-family:Inter;position:relative;
  background:radial-gradient(900px 600px at 12% 0%,#24477f 0%,transparent 60%),radial-gradient(700px 500px at 100% 100%,#1c3765 0%,transparent 65%),#0f1e3a}
.frame{position:absolute;inset:22px;border:1.5px solid rgba(217,183,92,.55);border-radius:28px}
.frame::after{content:"";position:absolute;inset:8px;border:1px solid rgba(217,183,92,.22);border-radius:21px}
.sign{position:absolute;left:24px;bottom:20px;font:700 360px/1 Cinzel,serif;color:rgba(217,183,92,.09);white-space:nowrap}
.side{position:absolute;left:66px;top:112px;width:368px;height:496px;display:flex;flex-direction:column;justify-content:space-between}
.logo{width:178px;filter:brightness(1.18) saturate(1.05)}
h1{font:700 48px/1.14 Cinzel;letter-spacing:.5px;text-transform:uppercase;
  background:linear-gradient(170deg,#fff3cf,#d9b75c 55%,#b98f38);-webkit-background-clip:text;color:transparent;padding-bottom:4px}
.rule{width:120px;height:3px;border-radius:2px;background:#d9b75c;margin-top:18px}
.grid{position:absolute;left:470px;top:112px;width:744px;height:496px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:14px}
.tile{border-radius:22px;border:1px solid rgba(217,183,92,.34);background:linear-gradient(160deg,rgba(255,255,255,.11),rgba(255,255,255,.03));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.16);display:flex;flex-direction:column;align-items:center;padding:12px 12px 8px;overflow:hidden}
.label{font-size:15px;letter-spacing:2.2px;text-transform:uppercase;color:#e4c573;white-space:nowrap}
.body{flex:1;display:flex;align-items:center;justify-content:center;width:100%;min-height:0;font-size:31px}
.body svg{max-height:104px}
pre{font:500 21px/1.3 "DejaVu Sans Mono",monospace;text-align:left}
.katex{font-size:1.08em;white-space:nowrap;display:inline-block}
`;

const katexCss = `file://${root}/node_modules/katex/dist/katex.min.css`;
const body = ({ m, f, c }) =>
  m ? katex.renderToString(m, { throwOnError: true }) : f ? FIG[f] : `<pre>${c.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</pre>`;
const page = ([, title, sign, tiles]) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><link rel="stylesheet" href="${katexCss}"><style>${CSS}</style></head><body>
<div class="sign">${sign}</div><div class="frame"></div>
<div class="side"><img class="logo" src="${logo}"><div><h1>${title}</h1><div class="rule"></div></div></div>
<div class="grid">${tiles.map(([label, content]) => `<div class="tile"><div class="label">${label}</div><div class="body">${body(content)}</div></div>`).join("")}</div>
</body></html>`;

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const only = process.argv[3];
for (const cover of COVERS.filter((c) => !only || c[0] === only)) {
  const file = path.join(out, `${cover[0]}.html`);
  writeFileSync(file, page(cover));
  await tab.goto(`file://${file}`);
  // Une formule plus large que sa case est réduite plutôt que coupée.
  await tab.evaluate(async () => {
    await document.fonts.ready;
    for (const box of document.querySelectorAll(".body")) {
      const child = box.firstElementChild;
      const width = child.scrollWidth || child.getBoundingClientRect().width;
      const height = child.getBoundingClientRect().height;
      const k = Math.min(1, (box.clientWidth - 8) / width, box.clientHeight / height);
      if (k < 1) child.style.transform = `scale(${k})`;
    }
    for (const word of document.querySelectorAll("h1")) {
      let size = 48;
      while (word.scrollWidth > word.clientWidth && size > 28) word.style.fontSize = `${--size}px`;
    }
  });
  const png = await tab.screenshot();
  await sharp(png).webp({ quality: 90 }).toFile(path.join(out, `${cover[0]}.webp`));
}
await browser.close();
