"use client";

import { useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { parsePlanFeatures, type PlanFeatureValues } from "@/types/plans";
import { rulesFromPlan } from "@/lib/access/rules";
import { send } from "./shared";
import { sortPlans, type AdminPlan, type Notify } from "./types";

const API = "/api/admin/subscriptions";
type Saved = AdminPlan & { stripe_sync?: { ok: boolean } };

export type PlanPayload = Omit<AdminPlan, "id">;

/** Les formules et toutes leurs actions : la liste change tout de suite, et revient en arrière si le serveur refuse. */
export function usePlans(initial: AdminPlan[], notify: Notify) {
  const confirm = useConfirm();
  const [plans, setPlans] = useState(initial);
  const patch = (id: string, change: Partial<AdminPlan>) => setPlans((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));
  const find = (id: string | number) => plans.find((p) => String(p.id) === String(id));

  const put = async (before: AdminPlan, change: Partial<AdminPlan>, success: string) => {
    patch(before.id, change);
    const { data, error } = await send<Saved>(API, "PUT", { id: before.id, ...change });
    if (error !== null) {
      patch(before.id, before);
      notify("error", error);
      return false;
    }
    if (data.stripe_sync?.ok === false) notify("error", "Enregistré, mais Stripe n'a pas pu être mis à jour : réenregistre la formule.");
    else notify("success", success);
    return true;
  };

  const save = async (editing: AdminPlan | null, payload: PlanPayload) => {
    if (editing) return put(editing, payload, "Formule modifiée");
    const { data, error } = await send<Saved>(API, "POST", payload);
    if (error !== null) {
      notify("error", error);
      return false;
    }
    setPlans((list) => [...list, data]);
    if (data.stripe_sync?.ok === false) notify("error", "Formule créée, mais Stripe n'a pas suivi : réenregistrez-la.");
    else notify("success", "Formule créée");
    return true;
  };

  const duplicate = (plan: AdminPlan) =>
    save(null, {
      name: `${plan.name} (copie)`, description: plan.description, price: Number(plan.price), billing_interval: plan.billing_interval,
      trial_days: plan.trial_days ?? 0, promo_description: plan.promo_description, is_active: false, sort_order: (plan.sort_order ?? 0) + 1,
      features: { ...parsePlanFeatures(plan.features), popular: false, rules: rulesFromPlan(plan) },
    });

  const remove = async (plan: AdminPlan) => {
    if (!(await confirm(`Supprimer définitivement la formule « ${plan.name} » ?`))) return;
    setPlans((list) => list.filter((p) => p.id !== plan.id));
    const { error } = await send(`${API}?id=${plan.id}`, "DELETE");
    if (error !== null) {
      setPlans((list) => [...list, plan]);
      notify("error", error);
    } else notify("success", "Formule supprimée");
  };

  /** Nouvel ordre COMPLET : 10, 20, 30… en une seule requête. */
  const persistOrder = async (ordered: AdminPlan[]) => {
    const renumbered = ordered.map((p, i) => ({ ...p, sort_order: (i + 1) * 10 }));
    const changes = renumbered.filter((p) => find(p.id)?.sort_order !== p.sort_order);
    if (!changes.length) return;
    const before = plans;
    setPlans(renumbered);
    const { error } = await send(API, "PUT", { order: changes.map((p) => ({ id: p.id, sort_order: p.sort_order })) });
    if (error !== null) {
      setPlans(before);
      notify("error", "L'ordre n'a pas pu être enregistré.");
    } else notify("success", "Ordre enregistré");
  };

  /** Déplace la formule `fromId` à la place de `toId`. */
  const moveTo = (fromId: string, toId: string) => {
    const next = sortPlans(plans);
    const from = next.findIndex((p) => p.id === fromId);
    const to = next.findIndex((p) => p.id === toId);
    if (from < 0 || to < 0 || from === to) return;
    next.splice(to, 0, ...next.splice(from, 1));
    void persistOrder(next);
  };

  /** Fiches payantes d'une période : elles gardent leurs places dans l'ordre général, entre elles dans le nouvel ordre. */
  const reorder = (orderedIds: (string | number)[]) => {
    const all = sortPlans(plans);
    const members = new Set(orderedIds.map(String));
    const slots = all.flatMap((p, i) => (members.has(String(p.id)) ? [i] : []));
    const next = [...all];
    orderedIds.forEach((id, k) => {
      const p = find(id);
      if (p && slots[k] !== undefined) next[slots[k]] = p;
    });
    void persistOrder(next);
  };

  const moveInterval = (id: string | number, interval: string) => {
    const plan = find(id);
    if (plan && plan.billing_interval !== interval) void put(plan, { billing_interval: interval }, "Période mise à jour");
  };

  const toggleVisible = (id: string | number) => {
    const plan = find(id);
    if (plan) void put(plan, { is_active: !plan.is_active }, plan.is_active ? "Formule masquée aux clients" : "Formule affichée aux clients");
  };

  /** « Populaire » : présentation par période, une seule fiche par période ; par formule, chaque durée se marque librement. */
  const togglePopular = (id: string | number, exclusive: boolean) => {
    const plan = find(id);
    if (!plan) return;
    const of = (p: AdminPlan): PlanFeatureValues => parsePlanFeatures(p.features);
    const on = of(plan).popular !== true;
    const touched = plans.filter((p) => p.id === plan.id || (exclusive && on && p.billing_interval === plan.billing_interval && Number(p.price) > 0 && of(p).popular === true));
    for (const p of touched) void put(p, { features: { ...of(p), popular: p.id === plan.id ? on : false } }, on ? "Fiche mise en avant" : "Étiquette retirée");
  };

  return { plans, setPlans, save, duplicate, remove, moveTo, reorder, moveInterval, toggleVisible, togglePopular };
}

export type PlansApi = ReturnType<typeof usePlans>;
