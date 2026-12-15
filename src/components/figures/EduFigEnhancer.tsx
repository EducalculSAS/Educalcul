"use client";

import { useEffect } from "react";

/**
 * Redessine les figures EduFig de la page à partir de leur description : un changement de style ou de moteur
 * s'applique ainsi à tout le contenu déjà enregistré. Les figures « interactive » deviennent manipulables : on déplace
 * leurs points libres à la souris ou au doigt, et tout ce qui en dépend (images, milieux, mesures) suit.
 * Monté une seule fois à la racine. Le moteur (et mathjs) n'est téléchargé que si la page contient une figure.
 */
export default function EduFigEnhancer() {
  useEffect(() => {
    let scheduled = false;
    const scan = () => {
      scheduled = false;
      const els = [...document.querySelectorAll<HTMLElement>("figure.edu-fig[data-edufig]:not([data-ef-wired])")];
      if (!els.length) return;
      els.forEach((el) => el.setAttribute("data-ef-wired", "1"));
      import("./eduFigWire")
        .then(({ wireFigure }) => els.forEach(wireFigure))
        .catch((error) => console.warn("[edufig]", error));
    };
    const schedule = () => { if (!scheduled) { scheduled = true; window.setTimeout(scan, 30); } };
    const observer = new MutationObserver((records) => {
      if (records.some((r) => !(r.target instanceof Element && r.target.closest("figure.edu-fig")))) schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    schedule();
    return () => observer.disconnect();
  }, []);
  return null;
}
