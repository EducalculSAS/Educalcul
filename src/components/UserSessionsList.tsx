"use client";

import SectionTitle from "@/components/SectionTitle";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Smartphone, X } from "lucide-react";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { groupDevices } from "@/lib/groupDevices";

interface Session {
  id: string;
  created_at: string;
  updated_at: string | null;
  user_agent: string | null;
  label: string | null;
  is_current: boolean;
}

/** "Sur quels appareils suis-je connecté ?" + déconnexion à distance — pour
 * tout compte (parent, enfant), pas seulement les admins (qui ont déjà
 * l'équivalent via les appareils de confiance 2FA). */
export default function UserSessionsList() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [revoking, setRevoking] = useState<string | null>(null);

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }
    const res = await fetch("/api/user/sessions", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const data = await res.json();
    if (res.ok) setSessions(data.sessions);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const devices = groupDevices(sessions);

  const revoke = async (ids: string[]) => {
    setRevoking(ids[0]);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const done = await Promise.all(ids.map((id) => fetch(`/api/user/sessions/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${session.access_token}` } }).then((r) => (r.ok ? id : null)).catch(() => null)));
      setSessions((s) => s.filter((x) => !done.includes(x.id)));
    } finally {
      setRevoking(null);
    }
  };

  // Rien à gérer : pas de carte vide « Aucune session active ».
  if (loading || sessions.length === 0) return null;

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] p-6">
      <SectionTitle emblem="lock">Appareils connectés</SectionTitle>
      {(
        <div className="space-y-2">
          {devices.map((s) => (
            <div key={s.id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 border border-gray-200">
              <span className="flex items-start gap-2 text-sm text-gray-600 min-w-0">
                <Smartphone className="w-4 h-4 mt-0.5 shrink-0 text-gray-400" />
                <span className="min-w-0">
                  <span className="block font-medium text-gray-700">
                    {s.label || "Appareil inconnu"}
                    {s.is_current && <span className="ml-2 text-xs font-semibold text-green-600">cet appareil</span>}
                  </span>
                  <span className="block text-xs text-gray-400">
                    Actif le {new Date(s.updated_at || s.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}
                    {s.ids.length > 1 && `, ${s.ids.length} connexions`}
                  </span>
                </span>
              </span>
              {s.otherIds.length > 0 && (
                <GlassIconButton icon={X} color="red" size="sm" onClick={() => revoke(s.otherIds)} disabled={revoking === s.otherIds[0]} loading={revoking === s.otherIds[0]} aria-label={s.is_current ? "Déconnecter les autres connexions de ce type d'appareil" : "Déconnecter cet appareil"} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
