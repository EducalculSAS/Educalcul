import { useEffect } from "react";

/** La page cachée derrière un plein écran ou une fenêtre ne défile pas (sur iPhone, elle « attrapait » le geste). */
export function useScrollLock(active = true): void {
  useEffect(() => {
    if (!active) return;
    const locked = [document.documentElement, document.body];
    const before = locked.map((el) => [el.style.overflow, el.style.overscrollBehavior]);
    locked.forEach((el) => { el.style.overflow = "hidden"; el.style.overscrollBehavior = "none"; });
    return () => locked.forEach((el, i) => { [el.style.overflow, el.style.overscrollBehavior] = before[i]; });
  }, [active]);
}
