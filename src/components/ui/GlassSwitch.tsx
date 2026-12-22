"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useLiquidAllowed } from "@/components/ui/LiquidGlass";

const LiquidSwitchCanvas = dynamic(() => import("@/components/ui/liquid/LiquidSwitchCanvas"), { ssr: false });

/**
 * Interrupteur « verre liquide » (activer / désactiver) — le seul du site :
 * toute case oui/non passe par lui. La pastille gonfle en loupe de verre en
 * traversant la piste (comme sur iOS). Sans WebGL2, la version CSS reste. `tone="danger"` : la position ACTIVE est rouge (ex. maintenance).
 */
export default function GlassSwitch({
  checked,
  onChange,
  disabled = false,
  label,
  tone = "default",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  /** Texte lu par les lecteurs d'écran. */
  label: string;
  tone?: "default" | "danger";
}) {
  const [pressed, setPressed] = useState(false);
  const [ready, setReady] = useState(false);
  const liquid = useLiquidAllowed();
  const onTrack =
    tone === "danger"
      ? "linear-gradient(180deg, rgba(239,68,68,0.95), rgba(220,38,38,0.95))"
      : "linear-gradient(180deg, rgba(34,197,94,0.95), rgba(22,163,74,0.95))";
  // Pastille : 30 px, 36 px pendant l'appui ; ancrée du côté où elle repart.
  const w = pressed ? 36 : 30;
  const x = checked ? 60 - 4 - w : 4;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      className="relative inline-flex h-[26px] w-[60px] shrink-0 items-center rounded-full border transition-[background,border-color] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--greek-blue)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      style={ready ? { background: "transparent", borderColor: "transparent", touchAction: "manipulation" } : {
        background: checked ? onTrack : "rgba(127,140,165,0.32)",
        borderColor: checked ? "rgba(255,255,255,0.35)" : "rgba(127,140,165,0.3)",
        boxShadow: "inset 0 1px 2px rgba(15,30,58,0.18)",
        touchAction: "manipulation",
      }}
    >
      {/* Le bouton a un bord de 1 px : le dessin part de son bord extérieur. */}
      <span className="absolute -left-px -top-px" aria-hidden="true">
        {liquid && <LiquidSwitchCanvas checked={checked} pressed={pressed} color={tone === "danger" ? "#dc2626" : "#22a55a"} height={26} onReady={() => setReady(true)} />}
      </span>
      {!ready && <span
        aria-hidden="true"
        className="absolute top-1/2 h-5 rounded-full"
        style={{
          left: 0,
          width: w,
          transform: `translate(${x}px, -50%)`,
          background: "linear-gradient(180deg, #fff 0%, rgba(245,247,250,0.96) 100%)",
          boxShadow: "0 2px 6px rgba(15,30,58,0.28), inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 1px rgba(15,30,58,0.06)",
          transition: "transform 0.38s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.22s ease",
        }}
      />}
    </button>
  );
}
