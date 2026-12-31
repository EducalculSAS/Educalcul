import { fetchAdminStats } from "@/lib/adminStats";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";

async function isSupportOnly() {
  const me = await getServerUser();
  if (!me) return false;
  const { data } = await supabaseAdmin.from("users").select("admin_level").eq("id", me.id).maybeSingle();
  return data?.admin_level === "support";
}

export default async function AdminDashboard() {
  const [data, supportOnly] = await Promise.all([fetchAdminStats(), isSupportOnly()]);
  return <AdminDashboardClient initialData={data} supportOnly={supportOnly} />;
}
