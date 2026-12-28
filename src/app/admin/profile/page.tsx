import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { USER_SELECT_COLUMNS } from "@/lib/userColumns";
import AdminProfileClient from "@/components/admin/AdminProfileClient";

const ADMIN_AVATAR = "/logo.png";

export default async function AdminProfilePage() {
  const user = await getServerUser();

  const { data } = await supabaseAdmin
    .from("users")
    .select(USER_SELECT_COLUMNS)
    .eq("id", user?.id ?? 0)
    .maybeSingle();

  return (
    <AdminProfileClient
      initialFormData={{
        first_name: data?.first_name || "",
        last_name: data?.last_name || "",
        child_username: data?.child_username || "",
        email: data?.email || "",
        avatar: ADMIN_AVATAR,
        equipped_border: data?.equipped_border || "none",
        name_color: data?.name_color || "default",
      }}
    />
  );
}
