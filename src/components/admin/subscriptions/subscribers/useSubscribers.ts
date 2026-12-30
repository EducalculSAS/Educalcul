"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Subscriber } from "@/lib/adminSubscribers";
import { send } from "../shared";
import type { Notify } from "../types";

const DAY = 86_400_000;

/** Abonnés et actions de l'admin sur eux (les mêmes que sur la fiche du compte). */
export function useSubscribers(initial: Subscriber[], notify: Notify) {
  const router = useRouter();
  const [state, setState] = useState({ source: initial, list: initial });
  // Le serveur a renvoyé une liste neuve (router.refresh) : elle remplace la nôtre.
  if (state.source !== initial) setState({ source: initial, list: initial });
  const patch = (id: number, change: Partial<Subscriber>) =>
    setState((s) => ({ ...s, list: s.list.map((x) => (x.id === id ? { ...x, ...change } : x)) }));

  const act = async (sub: Subscriber, change: Partial<Subscriber>, action: string, payload: object, success: string) => {
    patch(sub.id, change);
    const { error } = await send(`/api/admin/user-detail?id=${sub.user!.id}`, "POST", { action, payload });
    if (error !== null) {
      patch(sub.id, sub);
      return notify("error", error);
    }
    notify("success", success);
    router.refresh();
  };

  const addTime = (sub: Subscriber, days: number) => {
    const from = Math.max(sub.current_period_end ? Date.parse(sub.current_period_end) : 0, Date.now());
    return act(sub, { current_period_end: new Date(from + days * DAY).toISOString() }, "add_free_time", { days }, `${days} jours ajoutés`);
  };

  const offer = (sub: Subscriber, planId: string, days: number | null) =>
    act(
      sub,
      { plan_id: planId, status: "active", stripe_subscription_id: null, has_paid: false, cancel_at_period_end: false, ...(days ? { current_period_end: new Date(Date.now() + days * DAY).toISOString() } : {}) },
      "set_plan", { plan_id: planId, billing_mode: "offert", days }, "Formule offerte",
    );

  const bill = (sub: Subscriber, planId: string) => act(sub, { plan_id: planId, status: "active" }, "set_plan", { plan_id: planId }, "Formule facturée via Stripe");

  return { subscribers: state.list, addTime, offer, bill };
}

export type SubscriberActions = ReturnType<typeof useSubscribers>;
