import { fetchAdminStats } from "@/lib/adminStats";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";

async function getAdminLevel() {
  const me = await getServerUser();
  if (!me) return null;
  const { data } = await supabaseAdmin.from("users").select("admin_level").eq("id", me.id).maybeSingle();
  return data?.admin_level ?? null;
}

export default async function AdminDashboard() {
  const [data, adminLevel] = await Promise.all([fetchAdminStats(), getAdminLevel()]);
  return <AdminDashboardClient initialData={data} adminLevel={adminLevel} />;
}
