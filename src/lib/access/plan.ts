import "server-only";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getLiveSubscription } from "@/lib/subscriptionLive";
import { rulesFromPlan } from "@/lib/access/rules";

/** Formule qui s'applique aujourd'hui au compte qui paie (le parent pour un élève). */
export const getPayerPlan = cache(async (payerAuthId: string) => {
  const [sub, { data: plans }] = await Promise.all([
    getLiveSubscription(payerAuthId),
    supabaseAdmin.from("subscription_plans").select("id, name, price, features"),
  ]);
  const own = sub?.plan_id ? plans?.find((p) => p.id === Number(sub.plan_id)) : undefined;
  const plan = own ?? plans?.find((p) => Number(p.price) === 0) ?? null;
  return {
    planId: plan?.id ?? null,
    planName: plan?.name ?? "Découverte",
    isPaid: Number(plan?.price) > 0,
    rules: rulesFromPlan(plan),
  };
});
