"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";

const PING_EVERY_MS = 2 * 60 * 1000;
const MIN_GAP_MS = 25 * 1000;

async function sendPing() {
  const { data: { session } } = await supabase.auth.getSession();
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
 * Présence et position de l'utilisateur connecté (admin, parent, élève) : un signal à l'arrivée, au retour sur l'onglet
 * (il a pu se déplacer) et toutes les 2 min tant que l'onglet est visible.
 */
export function usePresencePing(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let last = 0;
    const ping = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < MIN_GAP_MS) return;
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
  }, [enabled]);
}
