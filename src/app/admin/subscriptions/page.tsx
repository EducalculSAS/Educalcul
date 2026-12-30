import { supabaseAdmin } from "@/lib/supabaseClient";
import { selectAllPages } from "@/lib/selectAllPages";
import { normalizePricingConfig } from "@/lib/pricingConfig";
import SubscriptionsAdmin from "@/components/admin/subscriptions/SubscriptionsAdmin";
import { fetchAdminSubscribers } from "@/lib/adminSubscribers";

export default async function AdminSubscriptionsPage() {
  const [{ data: plans, error }, codes, { data: pricingRow }, { subscribers, parents }] = await Promise.all([
    supabaseAdmin.from("subscription_plans").select("*").order("sort_order").order("id"),
    // Paginé : un code par parent, bien plus de 1000 au lancement.
    selectAllPages((from, to) =>
      supabaseAdmin
        .from("referral_codes")
        .select(`
        *,
        owner:owner_user_id ( id, first_name, last_name, email ),
        referral_uses ( id, used_at, used_by_user_id )
      `)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    supabaseAdmin.from("app_settings").select("value").eq("key", "pricing_config").maybeSingle(),
    fetchAdminSubscribers(),
  ]);

  if (error) throw error;

  return (
    <SubscriptionsAdmin
      initialPlans={plans ?? []}
      initialSubscribers={subscribers}
      parents={parents}
      initialCodes={codes || []}
      initialPricingConfig={normalizePricingConfig(pricingRow?.value)}
    />
  );
}
