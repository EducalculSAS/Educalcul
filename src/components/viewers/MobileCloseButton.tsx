"use client";

import { createContext, useContext } from "react";
import GlassCloseButton from "@/components/ui/GlassCloseButton";

/** Fournie par le lecteur plein écran : sur téléphone son bandeau « titre + croix » disparaît (il mangeait de la place),
 * la croix est alors reprise par la barre du lecteur lui-même. */
export const FullscreenCloseContext = createContext<(() => void) | null>(null);

export default function MobileCloseButton() {
  const close = useContext(FullscreenCloseContext);
  if (!close) return null;
  return (
    <div className="md:hidden flex-shrink-0">
      <GlassCloseButton onClick={close} size="sm" />
    </div>
  );
}
