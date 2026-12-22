"use client";

import { useEffect, useRef } from "react";
import { drawTrack, scaleOptics } from "@/components/liquid-glass/controls/glass/draw";
import { PRESS, pressedLens, saturate, sliderOptics, stepSpring, type Spring } from "@/components/liquid-glass/controls/glass/physics";
import { useGlassCanvas } from "@/components/liquid-glass/controls/glass/useGlassCanvas";

// Adapté de controls/Switch.tsx (bilalgursen/liquid-glass, MIT) : même dessin et mêmes ressorts, comportement porté par GlassSwitch.
// Unités de dessin : piste de 60 de haut, pastille de 51 (proportions iOS).
const TRACK = { w: 137, h: 60 };
const KNOB = { w: 81, h: 51 };
const PAD = (TRACK.h - KNOB.h) / 2;
const MARGIN = { x: 60, top: 50, bottom: 130 };
const TRAVEL = TRACK.w - KNOB.w - PAD * 2;
const LENS_SCALE = 1.55;

/** La pastille gonfle en loupe de verre pendant qu'elle traverse la piste, puis redevient blanche. */
export default function LiquidSwitchCanvas({ checked, pressed, color, height, onReady }: {
  checked: boolean; pressed: boolean; color: string; height: number; onReady: () => void;
}) {
  const unit = height / TRACK.h;
  const sim = useRef({ pos: { x: checked ? 1 : 0, v: 0 } as Spring, press: { x: 0, v: 0 } as Spring });
  const drawn = useRef(false);
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; });

  const size = { width: (TRACK.w + MARGIN.x * 2) * unit, height: (TRACK.h + MARGIN.top + MARGIN.bottom) * unit };
  const { canvasRef } = useGlassCanvas({
    ...size,
    unit,
    cursorLight: true,
    step(dt, reduced) {
      const s = sim.current;
      const target = checked ? 1 : 0;
      if (reduced) {
        s.pos = { x: target, v: 0 };
        s.press = { x: 0, v: 0 };
        return false;
      }
      const travelling = Math.abs(s.pos.x - target) > 0.08;
      const a = stepSpring(s.pos, target, 15, 0.7, dt);
      const b = stepSpring(s.press, pressed || travelling ? 1 : 0, PRESS.omega, PRESS.zeta, dt);
      return a || b;
    },
    draw(bg, _fg, tokens) {
      const s = sim.current;
      if (!drawn.current) {
        drawn.current = true;
        queueMicrotask(() => ready.current());
      }
      drawTrack(bg, {
        x: MARGIN.x * unit, y: (MARGIN.top + TRACK.h / 2) * unit, length: TRACK.w * unit, height: TRACK.h * unit,
        fillEnd: (MARGIN.x + TRACK.w) * unit, track: tokens.track, accent: color, fillOpacity: saturate(s.pos.x),
      });
      const optics = { ...scaleOptics(sliderOptics, (KNOB.h * LENS_SCALE) / 120), refraction: 26, cornerRadius: 999 };
      const lens = pressedLens(s.press.x, KNOB, { w: KNOB.w * LENS_SCALE, h: KNOB.h * LENS_SCALE }, 1, optics);
      return {
        ...lens, x: MARGIN.x + PAD + KNOB.w / 2 + s.pos.x * TRAVEL, y: MARGIN.top + TRACK.h / 2,
        stretchX: 1, stretchY: 1, shiftX: 0, frostCenter: "#ffffff", frostEdge: "#e9ebef",
      };
    },
  });

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute max-w-none" style={{ left: -MARGIN.x * unit, top: -MARGIN.top * unit, ...size }} />;
}
