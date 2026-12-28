import type { CurrentSubscription } from "@/components/parent/SubscriptionClient";
import { isSubscriptionLive } from "@/lib/subscriptionLive";
import type { Row } from "@/types/db";

/** Ce que la page Abonnement montre : l'abonnement en cours (ou à régler), sinon la formule gratuite avec la date de fin. */
export function currentPlanOf(
  sub: Partial<Row<"subscriptions">> | null | undefined,
  plans: { id: number; name: string; price: number; is_active?: boolean | null }[],
  now = Date.now(),
): CurrentSubscription {
  if (sub?.status && (sub.status === "past_due" || isSubscriptionLive(sub, now))) return sub as CurrentSubscription;
  const free = plans.find((p) => p.is_active !== false && Number(p.price) === 0);
  const ended = plans.find((p) => String(p.id) === String(sub?.plan_id));
  const end = sub?.current_period_end;
  return {
    plan_id: free ? String(free.id) : null,
    status: "active",
    stripe_customer_id: sub?.stripe_customer_id ?? null,
    // Résilié avant l'échéance : la fin réelle est la date de mise à jour.
    ended_at: ended && Number(ended.price) > 0 ? (end && Date.parse(end) <= now ? end : sub?.updated_at ?? end ?? null) : null,
    ended_plan_id: ended ? String(ended.id) : null,
    ended_plan_name: ended?.name ?? null,
  };
}
