"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { loadSupabase, mayHaveSession } from "@/lib/supabaseLazy";
import { PING_EVERY_MS } from "@/lib/sessionDurations";

const MIN_GAP_MS = 25 * 1000;
let last = 0;

async function sendPing() {
  const { data: { session } } = await (await loadSupabase()).auth.getSession();
  if (!session) return;
  const user_agent = navigator.userAgent;
  const device_type = /Mobi|Android|iPhone|iPad/i.test(user_agent) ? "mobile" : "desktop";
  await fetch("/api/user/track-login", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ device_type, user_agent }),
  });
}

/**
 * Présence et position de l'utilisateur connecté : un signal à l'arrivée sur une page, au retour sur l'onglet (il a pu
 * se déplacer) et toutes les 2 min tant que l'onglet est visible. Monté une seule fois, sur TOUT le site : c'est aussi
 * lui qui garde la session en vie côté serveur (voir lib/sessionExpiry.ts).
 */
export function usePresencePing() {
  const pathname = usePathname();
  useEffect(() => {
    const ping = () => {
      // Pas pendant une connexion en cours (/auth) : le compte n'est pas encore validé.
      if (pathname.startsWith("/auth/") || !mayHaveSession() || document.visibilityState !== "visible" || Date.now() - last < MIN_GAP_MS) return;
      last = Date.now();
      sendPing().catch(() => {});
    };

    ping();
    const timer = setInterval(ping, PING_EVERY_MS);
    document.addEventListener("visibilitychange", ping);
    window.addEventListener("focus", ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
      window.removeEventListener("focus", ping);
    };
  }, [pathname]);
}
