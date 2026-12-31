"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { trackLogout } from "@/lib/trackLogout";

import AppLoader from "@/components/AppLoader";

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    const handleLogout = async () => {
      await trackLogout();
      await supabase.auth.signOut({ scope: "local" });
      router.push("/");
      router.refresh(); // Force refresh to update server components/navbar state if needed
    };

    handleLogout();
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-[var(--greek-cream)]">
      <AppLoader />
    </div>
  );
}


