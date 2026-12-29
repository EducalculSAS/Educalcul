"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getMyProfile } from "@/lib/updateMyProfile";

/** Espaces élève et admin : renvoie un compte banni vers sa page. */
export default function PresenceTracker() {
  const router = useRouter();

  useEffect(() => {
    void getMyProfile<{ status?: string; ban_reason?: string | null }>()
      .catch(() => null)
      .then((user) => {
        if (user?.status === "inactive" || user?.ban_reason) router.push("/auth/banned");
      });
  }, [router]);

  return null;
}
