"use client";

import { useEffect, useRef } from "react";
import { roundRect, scaleOptics } from "@/components/liquid-glass/controls/glass/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from "@/components/liquid-glass/controls/glass/physics";
import { useGlassCanvas } from "@/components/liquid-glass/controls/glass/useGlassCanvas";

// Adapté de controls/Checkbox.tsx (bilalgursen/liquid-glass, MIT) : un capuchon de verre posé sur une case en creux, la coche se trace dessous.
const BOX = 100;
const MARGIN = { x: 40, top: 40, bottom: 120 };
const CAP = 1.2;
const SWELL = 1.18;
const RADIUS = 30;
const MARK = [[-0.27, 0.02], [-0.08, 0.2], [0.29, -0.2]];

export default function LiquidCheckCanvas({ checked, pressed, box, onReady }: { checked: boolean; pressed: boolean; box: number; onReady: () => void }) {
  const unit = box / BOX;
  const sim = useRef({ fill: { x: checked ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring });
  const drawn = useRef(false);
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; });

  const size = { width: (BOX + MARGIN.x * 2) * unit, height: (BOX + MARGIN.top + MARGIN.bottom) * unit };
  const { canvasRef } = useGlassCanvas({
    ...size,
    unit,
    cursorLight: true,
    step(dt, reduced) {
      const s = sim.current;
      if (reduced) {
        s.fill = { x: checked ? 1 : 0, v: 0 };
        s.press = { x: 0, v: 0 };
        return false;
      }
      const a = stepSpring(s.fill, checked ? 1 : 0, 18, 1, dt);
      const b = stepSpring(s.press, pressed ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
      return a || b;
    },
    draw(bg) {
      if (!drawn.current) {
        drawn.current = true;
        queueMicrotask(() => ready.current());
      }
      const s = sim.current;
      const dark = document.documentElement.dataset.theme === "dark";
      const x = MARGIN.x * unit;
      const y = MARGIN.top * unit;
      const r = (RADIUS / BOX) * box;
      roundRect(bg, x, y, box, box, r);
      bg.fillStyle = dark ? "rgba(255,255,255,0.14)" : "rgba(15,30,58,0.12)";
      bg.fill();
      const p = saturate(s.fill.x);
      if (p > 0) {
        bg.save();
        bg.globalAlpha = p;
        roundRect(bg, x, y, box, box, r);
        bg.fillStyle = dark ? "#3a6fc4" : "#1d3a70";
        bg.fill();
        if (p > 0.02) {
          const pts = MARK.map(([px, py]) => [x + box / 2 + px * box, y + box / 2 + py * box]);
          const length = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) + Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
          bg.strokeStyle = "#ffffff";
          bg.lineWidth = box * 0.13;
          bg.lineCap = "round";
          bg.lineJoin = "round";
          bg.setLineDash([length, length]);
          bg.lineDashOffset = length * (1 - p);
          bg.beginPath();
          bg.moveTo(pts[0][0], pts[0][1]);
          bg.lineTo(pts[1][0], pts[1][1]);
          bg.lineTo(pts[2][0], pts[2][1]);
          bg.stroke();
        }
        bg.restore();
      }
      const scaled = scaleOptics(sliderOptics, (BOX * CAP * SWELL) / 120);
      const optics = { ...scaled, restRefraction: scaled.refraction * 0.55, cornerRadius: RADIUS * CAP * SWELL };
      const lens = pressedLens(s.press.x, { w: BOX * CAP, h: BOX * CAP }, { w: BOX * CAP * SWELL, h: BOX * CAP * SWELL }, 0, optics);
      lens.radius = RADIUS * (lens.hy / (BOX / 2));
      return { ...lens, x: MARGIN.x + BOX / 2, y: MARGIN.top + BOX / 2, stretchX: 1, stretchY: 1, shiftX: 0 };
    },
  });

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute max-w-none" style={{ left: -MARGIN.x * unit, top: -MARGIN.top * unit, ...size }} />;
}
