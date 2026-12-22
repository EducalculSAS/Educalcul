"use client";

import { useState, type InputHTMLAttributes } from "react";
import dynamic from "next/dynamic";
import { useLiquidAllowed } from "@/components/ui/LiquidGlass";

const LiquidCheckCanvas = dynamic(() => import("@/components/ui/liquid/LiquidCheckCanvas"), { ssr: false });

/**
 * Case à cocher « verre liquide » — la seule du site, avec GlassSwitch pour les oui/non.
 * C'est un vrai `<input type="checkbox">` (clavier, formulaires, `<label>` cliquable, lecteurs d'écran) : le verre est dessiné par-dessous,
 * il gonfle à l'appui et la coche se trace. Sans WebGL2, la pastille CSS reste.
 * Accepte les mêmes props qu'un input (checked, onChange, disabled, required, aria-label…).
 */
export default function GlassCheckbox({ className = "", large = false, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> & { large?: boolean }) {
  const [pressed, setPressed] = useState(false);
  const [ready, setReady] = useState(false);
  const liquid = useLiquidAllowed();
  const release = () => setPressed(false);
  return (
    <span className={`glass-check ${large ? "glass-check-lg" : ""} ${ready ? "is-liquid" : ""} relative inline-flex shrink-0 ${className}`}>
      {liquid && <LiquidCheckCanvas checked={!!props.checked} pressed={pressed} box={large ? 25.6 : 20} onReady={() => setReady(true)} />}
      <input
        type="checkbox"
        onPointerDown={() => setPressed(true)}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        className="glass-check-input peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        {...props}
      />
      <span aria-hidden="true" className="glass-check-box">
        <svg viewBox="0 0 16 16" className="glass-check-mark" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
    </span>
  );
}
