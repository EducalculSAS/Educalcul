import "server-only";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getLiveSubscription } from "@/lib/subscriptionLive";
import { ADMIN_RULES, rulesFromPlan, type PlanRules } from "@/lib/access/rules";

export interface Account {
  id: number | null;
  role: string;
  gradeLevel: string | null;
  extraLevels: string[] | null;
  /** Compte dont l'abonnement est lu : le parent pour un élève lié. */
  payerAuthId: string;
  planId: number | null;
  planName: string;
  isPaid: boolean;
  rules: PlanRules;
}

/** Qui est ce compte et que lui ouvre sa formule aujourd'hui. Mémorisé le temps d'une page. */
export const getAccount = cache(async (authId: string): Promise<Account> => {
  const { data: user } = await supabaseAdmin.from("users").select("id, role, parent_id, grade_level, extra_levels").eq("auth_id", authId).maybeSingle();
  let payerAuthId = authId;
  if (user?.role === "child" && user.parent_id) {
    const { data: parent } = await supabaseAdmin.from("users").select("auth_id").eq("id", user.parent_id).maybeSingle();
    if (parent?.auth_id) payerAuthId = parent.auth_id;
  }
  const base = {
    id: user?.id ?? null,
    role: user?.role ?? "",
    gradeLevel: user?.grade_level ?? null,
    extraLevels: user?.extra_levels ?? null,
    payerAuthId,
  };
  if (user?.role === "admin") return { ...base, planId: null, planName: "Admin", isPaid: true, rules: ADMIN_RULES };

  const [sub, { data: plans }] = await Promise.all([
    getLiveSubscription(payerAuthId),
    supabaseAdmin.from("subscription_plans").select("id, name, price, features"),
  ]);
  const own = sub?.plan_id ? plans?.find((p) => p.id === Number(sub.plan_id)) : undefined;
  const plan = own ?? plans?.find((p) => Number(p.price) === 0) ?? null;
  return {
    ...base,
    planId: plan?.id ?? null,
    planName: plan?.name ?? "Découverte",
    isPaid: Number(plan?.price) > 0,
    rules: rulesFromPlan(plan),
  };
});

export async function getRules(authId: string): Promise<PlanRules> {
  return (await getAccount(authId)).rules;
}
