"use client";

import dynamic from "next/dynamic";
import Emblem3D from "@/components/Emblem3D";
import { isOnline, type User } from "./types";

const UserMap = dynamic(
  () => import("./UserMap"),
  { ssr: false, loading: () => <div className="h-full w-full bg-gray-50 animate-pulse flex items-center justify-center text-gray-400 text-sm">Chargement de la carte...</div> }
);

export default function UsersMapCard({ users, currentAuthId }: { users: User[]; currentAuthId: string }) {
  const onlineCount = users.filter(u => isOnline(u) && u.auth_id !== currentAuthId).length;

  // Positions approximatives basées sur l'IP de connexion
  const mapUsers = users.filter(u => u.latitude && u.longitude).map(u => ({
    id: u.id, name: `${u.first_name} ${u.last_name}`, email: u.email,
    status: u.status, lat: u.latitude!, lng: u.longitude!, role: u.role,
    city: u.last_login_city, lastActive: u.last_active_at, isOnline: isOnline(u),
  }));

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] p-4 sm:p-6 relative z-0 overflow-hidden">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4 relative z-10">
        <div>
          <h2 className="text-lg font-bold text-[var(--greek-blue)] flex items-center gap-2">
            <Emblem3D kind="globe" size={28} float={false} />Carte des connexions
          </h2>
          <p className="text-sm text-gray-500">Position estimée d&apos;après la connexion internet : elle peut être décalée de plusieurs kilomètres.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-green-50 px-3 py-1 rounded-full border border-green-100">
            <span className="relative flex h-2 w-2">
              {onlineCount > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />}
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
            <span className="text-xs font-bold text-green-700">{onlineCount} en ligne</span>
          </div>
          <span className="text-xs text-gray-400 hidden sm:inline">Actif dans les 5 dernières minutes</span>
        </div>
      </div>
      <div className="w-full overflow-hidden rounded-xl" style={{ height: "clamp(220px, 50vw, 400px)" }}>
        <UserMap users={mapUsers} />
      </div>
    </div>
  );
}
