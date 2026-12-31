import { fetchAdminStats } from "@/lib/adminStats";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";

export default async function AdminDashboard() {
  return <AdminDashboardClient initialData={await fetchAdminStats()} />;
}
