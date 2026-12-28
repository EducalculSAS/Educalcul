import { redirect } from "next/navigation";
import { getLiveSubscription } from "@/lib/subscriptionLive";

import { getServerUser, createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import ParentProfileSettings from "@/components/parent/ParentProfileSettings";
import ParentAlertSettings from "@/components/parent/ParentAlertSettings";
import { getAlertPrefs } from "@/lib/studentStore";

export default async function ParentProfilePage() {
  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");

  const supabase = await createSupabaseServerClient();
  const [{ data: { session } }, { data: profile }, { count: childrenCount }, alertPrefs] = await Promise.all([
    supabase.auth.getSession(),
    supabaseAdmin
      .from("users")
      .select("id, first_name, last_name, role, email, avatar, equipped_border, notif_weekly_reports, notif_offers_news")
      .eq("id", authUser.id)
      .maybeSingle(),
    supabaseAdmin.from("users").select("id", { count: "exact", head: true }).eq("parent_id", authUser.id).eq("role", "child"),
    getAlertPrefs(authUser.id),
  ]);
  if (!profile || profile.role !== "parent") redirect("/dashboard");

  const au = session?.user;
  const googleLinked = !!au?.identities?.some((id) => id.provider === "google");
  const sub = au?.id ? await getLiveSubscription<{ cancel_at_period_end: boolean | null }>(au.id, "cancel_at_period_end") : null;
  const hasActiveSubscription = !!sub && !sub.cancel_at_period_end;

  return (
    <div className="min-h-screen bg-[var(--greek-cream)]">
      <ParentProfileSettings
        initialFormData={{
          firstName: profile.first_name || "",
          lastName: profile.last_name || "",
          email: profile.email || "",
          phone: "",
          avatar: profile.avatar || "",
        }}
        equippedBorder={profile.equipped_border ?? null}
        initialNotifications={{
          notif_weekly_reports: profile.notif_weekly_reports ?? true,
          notif_offers_news: profile.notif_offers_news ?? false,
        }}
        initialGoogleLinked={googleLinked}
        initialHasActiveSubscription={hasActiveSubscription}
        initialChildrenCount={childrenCount ?? 0}
      >
        <ParentAlertSettings initial={alertPrefs} />
      </ParentProfileSettings>
    </div>
  );
}
