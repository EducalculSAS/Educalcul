"use client";

import { useEffect } from "react";

const CONTROLS = "input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea";
let seq = 0;

/** Relie un <label> sans « for » au premier champ qui le suit dans le même bloc, s'il n'a pas déjà d'étiquette. */
function link(label: HTMLLabelElement) {
  if (label.htmlFor || label.querySelector("input, select, textarea")) return;
  const parent = label.parentElement;
  if (!parent) return;
  const field = [...parent.querySelectorAll<HTMLElement>(CONTROLS)].find(
    (el) => label.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING,
  );
  if (!field || field.hasAttribute("aria-label") || field.hasAttribute("aria-labelledby")) return;
  if (field.id && document.querySelector(`label[for="${CSS.escape(field.id)}"]`)) return;
  if (!field.id) field.id = `champ-${++seq}`;
  label.htmlFor = field.id;
}

/**
 * Beaucoup de formulaires posent l'étiquette juste au-dessus du champ sans les relier :
 * un clic sur l'étiquette ne place pas le curseur et un lecteur d'écran n'annonce pas
 * ce qu'il faut saisir. Ce composant les relie après l'affichage, sans toucher au rendu.
 */
export default function LabelAutoLink() {
  useEffect(() => {
    let raf = 0;
    const scan = () => {
      raf = 0;
      document.querySelectorAll<HTMLLabelElement>("label:not([for])").forEach(link);
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(scan); };
    scan();
    const obs = new MutationObserver(schedule);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => { obs.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return null;
}
