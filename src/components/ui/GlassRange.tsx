"use client";

import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";
import dynamic from "next/dynamic";
import { useLiquidAllowed } from "@/components/ui/LiquidGlass";

const LiquidRangeCanvas = dynamic(() => import("@/components/ui/liquid/LiquidRangeCanvas"), { ssr: false });

/** Curseur « verre liquide » : un vrai `<input type="range">` (clavier, formulaires, lecteurs d'écran) dont la pastille devient une
 * loupe de verre quand on la tient. Mêmes props qu'un input. Sans WebGL2, le curseur du navigateur reste visible. */
export default function GlassRange({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { value: number; min: number; max: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  const [pressed, setPressed] = useState(false);
  const [ready, setReady] = useState(false);
  const liquid = useLiquidAllowed();
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const release = () => setPressed(false);
  const fraction = props.max > props.min ? (props.value - props.min) / (props.max - props.min) : 0;
  return (
    <span ref={box} className={`relative block h-9 rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--greek-gold)] ${className}`}>
      {liquid && width > 0 && <LiquidRangeCanvas fraction={fraction} pressed={pressed} width={width} height={36} onReady={() => setReady(true)} />}
      <input
        {...props}
        type="range"
        onPointerDown={() => setPressed(true)}
        onPointerUp={release}
        onPointerCancel={release}
        className={`glass-range absolute inset-0 m-0 h-full w-full cursor-pointer accent-[var(--greek-blue)] ${ready ? "opacity-0" : ""}`}
      />
    </span>
  );
}
