"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";

/** Rythme du clavier de l'iPhone : effet immédiat, une pause, puis répétition ; après une vingtaine de caractères, mot par mot. */
export const KEY_REPEAT = { delay: 500, every: 100, wordsAfter: 20, everyWord: 260 };

/** Attente avant la répétition suivante, après `count` effets, et ce qu'elle efface. */
export function nextRepeat(count: number, words: boolean): { wait: number; word: boolean } {
  const word = words && count >= KEY_REPEAT.wordsAfter;
  return { word, wait: count === 1 ? KEY_REPEAT.delay : word ? KEY_REPEAT.everyWord : KEY_REPEAT.every };
}

/**
 * Touche qui se répète tant qu'on la garde appuyée (effacer, flèches). `bind(action)` donne ses gestionnaires ; l'action reçoit `true`
 * quand elle doit avancer d'un mot entier. Elle part dès que le doigt se pose, pas quand il se lève.
 */
export function useKeyRepeat() {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Dernière version de l'action : le texte change à chaque répétition. */
  const latest = useRef<Record<string, (word: boolean) => void>>({});
  const pressed = useRef(false);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => {
    // Appli mise en arrière-plan pendant l'appui : le doigt levé n'est jamais signalé.
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);

  return (name: string, action: (word: boolean) => void, words = false) => {
    // Lu seulement par les répétitions, jamais pendant l'affichage.
    latest.current[name] = action;
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        if (e.button !== 0) return;
        stop();
        pressed.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        let count = 1;
        action(false);
        const again = () => {
          const { wait, word } = nextRepeat(count, words);
          timer.current = setTimeout(() => {
            count += 1;
            latest.current[name](word);
            again();
          }, wait);
        };
        again();
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onLostPointerCapture: stop,
      onContextMenu: (e: MouseEvent) => e.preventDefault(),
      onClick: (e: MouseEvent) => {
        // Le clic qui suit l'appui est déjà fait ; celui d'un clavier ou d'une aide à la lecture (sans appui) compte.
        if (!pressed.current || e.detail === 0) action(false);
        pressed.current = false;
      },
    };
  };
}
