"use client";

import { LiquidPane } from "@/components/ui/LiquidGlass";
import Emblem3D from "@/components/Emblem3D";
import { useEffect, useRef, useState, useCallback } from "react";
import { loadSupabase, mayHaveSession } from "@/lib/supabaseLazy";
import { usePresencePing } from "@/lib/usePresencePing";
import { IDLE_LOGOUT_MS, IDLE_WARN_MS, isIdle } from "@/lib/sessionDurations";
import { trackLogout } from "@/lib/trackLogout";
import GlassButton from "@/components/ui/GlassButton";

/**
 * Déconnexion sur inactivité (tout compte connecté). L'inactivité se mesure à l'horloge : les minuteurs s'arrêtent
 * pendant la veille, et le premier geste au réveil ne doit pas relancer une session expirée. Dernière activité
 * partagée entre les onglets. Le serveur applique la même règle (lib/sessionExpiry.ts).
 */
const KEY = "edu_last_activity";

export default function SessionStillHereModal() {
  usePresencePing();
  const [open, setOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const lastRef = useRef(0);
  const armRef = useRef(() => {});

  const doLogout = useCallback(async () => {
    if (!mayHaveSession()) return;
    try {
      await trackLogout();
      // "local" : les autres appareils du compte restent connectés.
      await (await loadSupabase()).auth.signOut({ scope: "local" });
    } catch {
      /* on redirige quoi qu'il arrive */
    }
    window.location.replace("/auth/connexion?reason=timeout");
  }, []);

  useEffect(() => {
    let warn: ReturnType<typeof setTimeout> | undefined;
    let logout: ReturnType<typeof setTimeout> | undefined;
    let countdown: ReturnType<typeof setInterval> | undefined;
    const lastActivity = () => Math.max(lastRef.current, Number(localStorage.getItem(KEY)) || 0);
    const clear = () => {
      clearTimeout(warn);
      clearTimeout(logout);
      clearInterval(countdown);
    };
    const schedule = () => {
      clear();
      setOpen(false);
      const elapsed = Date.now() - lastActivity();
      warn = setTimeout(() => {
        // Un autre onglet a été actif entre-temps, ou personne n'est connecté.
        if (!mayHaveSession() || !isIdle(lastActivity(), IDLE_WARN_MS)) return;
        setSecondsLeft(Math.max(0, Math.round((IDLE_LOGOUT_MS - (Date.now() - lastActivity())) / 1000)));
        setOpen(true);
        countdown = setInterval(() => setSecondsLeft((n) => (n > 1 ? n - 1 : 0)), 1000);
      }, Math.max(0, IDLE_WARN_MS - elapsed));
      logout = setTimeout(() => {
        if (!isIdle(lastActivity(), IDLE_LOGOUT_MS)) return schedule();
        void doLogout();
      }, Math.max(0, IDLE_LOGOUT_MS - elapsed));
    };
    const touch = () => {
      lastRef.current = Date.now();
      localStorage.setItem(KEY, String(lastRef.current));
      schedule();
    };
    const onActivity = () => {
      if (mayHaveSession() && isIdle(lastActivity(), IDLE_LOGOUT_MS)) void doLogout();
      else touch();
    };

    // Au chargement, c'est le serveur qui a jugé la session : on repart de maintenant.
    armRef.current = touch;
    touch();
    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "focus", "visibilitychange"];
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    return () => {
      events.forEach((e) => window.removeEventListener(e, onActivity));
      clear();
    };
  }, [doLogout]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[2000] p-4 modal-overlay">
      <div data-glass-host="" data-glass-surface="" className="glass-panel rounded-3xl w-full max-w-sm overflow-hidden backdrop-blur-[32px] backdrop-saturate-[1.4]">
            <LiquidPane />
        <div className="p-6 flex flex-col items-center text-center gap-3">
          <Emblem3D kind="clock" size={64} />
          <h2 className="text-lg font-semibold text-slate-800">Toujours là ?</h2>
          <p className="text-sm text-slate-600">
            Déconnexion pour inactivité dans <span className="font-bold text-[var(--greek-blue)]">{secondsLeft}s</span>.
            Un mouvement de souris ou un clic suffit pour rester connecté.
          </p>
          <GlassButton onClick={() => armRef.current()} variant="navy" fullWidth className="mt-2">
            Je suis toujours là
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
