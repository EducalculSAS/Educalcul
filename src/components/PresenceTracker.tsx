"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getMyProfile } from "@/lib/updateMyProfile";
import { usePresencePing } from "@/lib/usePresencePing";

/** Espaces élève et admin : renvoie un compte banni vers sa page, sinon signale sa présence. */
export default function PresenceTracker() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  usePresencePing(allowed);

  useEffect(() => {
    void getMyProfile<{ status?: string; ban_reason?: string | null }>()
      .catch(() => null)
      .then((user) => {
        if (user?.status === "inactive" || user?.ban_reason) router.push("/auth/banned");
        else setAllowed(true);
      });
  }, [router]);

  return null;
}
