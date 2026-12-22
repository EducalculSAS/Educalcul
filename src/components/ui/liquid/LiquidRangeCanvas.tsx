"use client";

import { useEffect, useRef } from "react";
import { drawTrack } from "@/components/liquid-glass/controls/glass/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from "@/components/liquid-glass/controls/glass/physics";
import { useGlassCanvas } from "@/components/liquid-glass/controls/glass/useGlassCanvas";

// Adapté de controls/RangeSlider.tsx (bilalgursen/liquid-glass, MIT).
const TRACK = 32;
const LENS = { w: 245, h: 120 };
const REST = { w: 132, h: 68 };
const MARGIN = { x: 80, top: 80, bottom: 220 };
const UNIT = 12 / TRACK;

export default function LiquidRangeCanvas({ fraction, pressed, width, height, onReady }: {
  fraction: number; pressed: boolean; width: number; height: number; onReady: () => void;
}) {
  const length = Math.max(width / UNIT, 1);
  const sim = useRef({ value: { x: fraction, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring, stretch: 0 });
  const drawn = useRef(false);
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; });

  const size = { width: width + MARGIN.x * 2 * UNIT, height: (MARGIN.top + MARGIN.bottom) * UNIT };
  const { canvasRef } = useGlassCanvas({
    ...size,
    unit: UNIT,
    cursorLight: true,
    step(dt, reduced) {
      const s = sim.current;
      if (reduced) {
        s.value = { x: fraction, v: 0 };
        s.press = { x: 0, v: 0 };
        s.stretch = 0;
        return false;
      }
      const moving = stepSpring(s.value, fraction, 30, 1, dt);
      const stretch = Math.max(-0.04, Math.min(0.04, s.value.v * length * 9e-5));
      s.stretch += (stretch - s.stretch) * Math.min(1, dt * 18);
      const pressing = stepSpring(s.press, pressed ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
      return moving || pressing || Math.abs(s.stretch) > 1e-4;
    },
    draw(bg, _fg, tokens) {
      if (!drawn.current) {
        drawn.current = true;
        queueMicrotask(() => ready.current());
      }
      const s = sim.current;
      const dark = document.documentElement.dataset.theme === "dark";
      drawTrack(bg, {
        x: MARGIN.x * UNIT, y: MARGIN.top * UNIT, length: width, height: TRACK * UNIT,
        fillEnd: (MARGIN.x + s.value.x * length) * UNIT, track: tokens.track, accent: dark ? "#3a6fc4" : "#1d3a70",
      });
      const lens = pressedLens(s.press.x, REST, LENS, 1, { ...sliderOptics, refraction: 37 });
      // La pastille s'arrête aux bouts, là où le curseur natif s'arrête aussi.
      const inset = REST.w / 2;
      return {
        ...lens, x: MARGIN.x + inset + saturate(s.value.x) * (length - inset * 2), y: MARGIN.top,
        stretchX: 1 + Math.abs(s.stretch), stretchY: 1 - Math.abs(s.stretch) * 0.45, shiftX: s.stretch * -60,
        frostCenter: "#ffffff", frostEdge: "#e9ebef",
      };
    },
  });

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute max-w-none" style={{ left: -MARGIN.x * UNIT, top: height / 2 - MARGIN.top * UNIT, ...size }} />;
}
