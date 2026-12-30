"use client";

import { useCallback, useEffect, useState } from "react";
import { getBootstrap } from "@/lib/bootstrap";
import { FREE_RULES, type PlanRules } from "@/lib/access/rules";

/** Réponse de /api/user/subscription-status. */
interface SubscriptionStatusResponse {
  plan_id?: number | null;
  plan_name?: string;
  status?: string;
  rules?: PlanRules | null;
  ai_uses_today?: number;
}

export interface SubscriptionInfo {
  plan_id: number | null;
  plan_name: string;
  status: string;
  rules: PlanRules;
  ai_uses_today: number;
  loading: boolean;
  /** Re-interroge /api/user/subscription-status (ex: après un message IA pour
   * rafraîchir le compteur du jour). */
  refresh: () => void;
}

const DEFAULT_INFO = {
  plan_id: null as number | null,
  plan_name: "Découverte",
  status: "active",
  rules: FREE_RULES,
  ai_uses_today: 0,
  loading: true,
};

// Plusieurs composants d'une page lisent l'abonnement (chat Calia,
// catalogues…) : une seule requête partagée, gardée quelques secondes.
// refresh() force une nouvelle lecture (ex. après une question à Calia).
const SUB_TTL_MS = 5_000;
let sharedSub: { at: number; promise: Promise<unknown | null> } | null = null;
function fetchSubscription(force: boolean): Promise<unknown | null> {
  if (force || !sharedSub || Date.now() - sharedSub.at > SUB_TTL_MS) {
    // Première lecture : celle, groupée, de l'ouverture de la page. Un rafraîchissement forcé interroge la route de l'abonnement.
    const promise = force
      ? fetch("/api/user/subscription-status").then((res) => (res.ok ? res.json() : null)).catch(() => null)
      : getBootstrap().then((b) => b?.subscription ?? null);
    sharedSub = { at: Date.now(), promise };
  }
  return sharedSub.promise;
}

export function useSubscription(): SubscriptionInfo {
  const [info, setInfo] = useState(DEFAULT_INFO);

  const apply = useCallback((d: SubscriptionStatusResponse | null) => {
    if (!d) { setInfo(i => ({ ...i, loading: false })); return; }
    setInfo({
      plan_id: d.plan_id ?? null,
      plan_name: d.plan_name ?? "Découverte",
      status: d.status ?? "none",
      rules: d.rules ?? FREE_RULES,
      ai_uses_today: d.ai_uses_today ?? 0,
      loading: false,
    });
  }, []);

  const load = useCallback(() => fetchSubscription(true).then((d) => apply(d as SubscriptionStatusResponse | null)), [apply]);
  useEffect(() => {
    let alive = true;
    fetchSubscription(false).then((d) => { if (alive) apply(d as SubscriptionStatusResponse | null); });
    return () => { alive = false; };
  }, [apply]);

  return { ...info, refresh: load };
}

/** Returns remaining AI uses (-1 = unlimited) */
export function aiRemaining(sub: SubscriptionInfo): number {
  const limit = sub.rules.calia_messages_per_day;
  return limit < 0 ? -1 : Math.max(0, limit - sub.ai_uses_today);
}
