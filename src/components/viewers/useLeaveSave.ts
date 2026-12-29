import { useEffect, useRef } from "react";

/** Enregistre quand l'élève quitte (onglet caché, rechargement, fermeture du lecteur) ; `onReturn` quand il revient. */
export function useLeaveSave(onLeave: () => void, onReturn: () => void) {
  const latest = useRef({ onLeave, onReturn });
  useEffect(() => { latest.current = { onLeave, onReturn }; });
  useEffect(() => {
    const change = () => (document.visibilityState === "hidden" ? latest.current.onLeave() : latest.current.onReturn());
    document.addEventListener("visibilitychange", change);
    return () => {
      document.removeEventListener("visibilitychange", change);
      latest.current.onLeave();
    };
  }, []);
}

/** `keepalive` (envoi qui survit au rechargement) est refusé par le navigateur au-delà de 64 Ko. */
export function postJson(url: string, body: unknown) {
  const text = JSON.stringify(body);
  return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: text, keepalive: text.length < 60_000 });
}
