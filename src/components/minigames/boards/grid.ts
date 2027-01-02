import type { PointerEvent } from "react";

export const BOARD = "relative mx-auto w-full max-w-[420px] aspect-square select-none touch-none rounded-2xl bg-white overflow-hidden";

/** Case sous le doigt, ou null hors de la grille. */
export function cellAt(event: PointerEvent<HTMLElement>, size: number): number | null {
  const box = event.currentTarget.getBoundingClientRect();
  const c = Math.floor(((event.clientX - box.left) / box.width) * size);
  const r = Math.floor(((event.clientY - box.top) / box.height) * size);
  return r >= 0 && c >= 0 && r < size && c < size ? r * size + c : null;
}

export const gridStyle = (size: number) => ({ gridTemplateColumns: `repeat(${size}, 1fr)`, gridTemplateRows: `repeat(${size}, 1fr)` });
