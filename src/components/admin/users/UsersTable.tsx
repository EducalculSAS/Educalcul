"use client";

import CrossMark from "@/components/ui/CrossMark";
import { useRouter } from "next/navigation";
import { Baby, Ban, CircleCheck, Download, Eye, Loader2, MapPin, Shield, Trash2, User as UserIcon } from "lucide-react";
import Link from "@/components/AppLink";
import AvatarWithBorder from "@/components/AvatarWithBorder";
import CheckMark from "@/components/ui/CheckMark";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassMenu from "@/components/ui/GlassMenu";
import { getLevelLabel } from "@/lib/constants";
import { isOnline, type User } from "./types";

const roleBadge = (role: string) => {
  if (role === "admin") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700"><Shield className="w-3 h-3" />Admin</span>;
  if (role === "parent") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700"><UserIcon className="w-3 h-3" />Parent</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700"><Baby className="w-3 h-3" />Élève</span>;
};

const statusBadge = (status: string) => {
  if (status === "active") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700"><CheckMark className="w-3 h-3" />Actif</span>;
  if (status === "inactive") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700"><CrossMark className="w-3 h-3" />Inactif</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700"><Loader2 className="w-3 h-3" />En attente</span>;
};

export default function UsersTable({
  users, filteredUsers, currentAuthId, onExport, onBan, onDelete,
}: {
  /** Liste complète : sert à retrouver les familles même quand la recherche filtre. */
  users: User[];
  filteredUsers: User[];
  /** Pas de bannissement ni de suppression sur sa propre ligne. */
  currentAuthId: string;
  onExport: (user: User) => void;
  onBan: (user: User) => void;
  onDelete: (user: User) => void;
}) {
  const router = useRouter();

  // Famille en un coup d'œil : la classe et le parent d'un élève, le nombre d'enfants d'un parent.
  const byId = new Map(users.map((u) => [String(u.id), u]));
  const kids = new Map<string, number>();
  for (const u of users) if (u.parent_id != null) kids.set(String(u.parent_id), (kids.get(String(u.parent_id)) ?? 0) + 1);
  const familyLine = (u: User): string => {
    if (u.role === "child") {
      const parent = u.parent_id != null ? byId.get(String(u.parent_id)) : undefined;
      return [u.grade_level ? getLevelLabel(u.grade_level) : "classe non choisie", parent ? `enfant de ${parent.first_name ?? ""} ${parent.last_name ?? ""}`.trim() : u.parent_id == null ? "sans parent" : ""].filter(Boolean).join(" · ");
    }
    if (u.role === "parent") { const c = kids.get(String(u.id)) ?? 0; return c ? `${c} enfant${c > 1 ? "s" : ""}` : "aucun enfant"; }
    return "";
  };

  const lastSeen = (u: User) => !u.last_active_at ? "Jamais connecté"
    : isOnline(u) ? "En ligne"
    : `Vu le ${new Date(u.last_active_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`;

  // Une liste et non un tableau : rien à faire défiler sur téléphone, et le menu « … » n'est jamais coupé.
  return (
    <ul className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] divide-y divide-gray-100">
      {filteredUsers.length === 0 && <li className="py-12 text-center text-sm text-gray-400">Aucun utilisateur trouvé</li>}
      {filteredUsers.map((user) => {
        const self = user.auth_id === currentAuthId;
        const name = `${user.first_name ?? ""} ${user.last_name ?? ""}`;
        const family = familyLine(user);
        return (
          <li key={user.id} className="flex items-center gap-3 px-4 sm:px-5 py-4">
            <AvatarWithBorder avatar={user.avatar} equippedBorder={user.equipped_border} name={name} size="sm" online={isOnline(user)} label="" />
            <div className="flex-1 min-w-0 md:grid md:grid-cols-[1fr_auto] md:items-center md:gap-4">
              <div className="min-w-0">
                <Link href={`/admin/users/detail?id=${user.id}`} className="font-semibold text-sm text-gray-800 hover:underline">{name}</Link>
                {user.email && <div className="text-xs text-gray-500 break-all">{user.email}</div>}
                {family && <div className="text-xs text-gray-500">{family}</div>}
                <div className="text-xs text-gray-400 flex flex-wrap items-center gap-x-2">
                  <span className={isOnline(user) ? "text-green-600 font-semibold" : ""}>{lastSeen(user)}</span>
                  {user.last_login_city && <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{user.last_login_city}</span>}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2 md:mt-0">
                {roleBadge(user.role)}
                {statusBadge(user.status)}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <GlassIconButton icon={Eye} color="navy" onClick={() => router.push(`/admin/users/detail?id=${user.id}`)} aria-label={`Voir le profil de ${name}`} />
              {!self && (
                <GlassIconButton
                  icon={user.status === "inactive" ? CircleCheck : Ban}
                  color={user.status === "inactive" ? "green" : "orange"}
                  onClick={() => onBan(user)}
                  aria-label={`${user.status === "inactive" ? "Réactiver" : "Bannir"} ${name}`}
                />
              )}
              <GlassMenu
                label={`Actions de ${name}`}
                size="md"
                items={[
                  { label: "Exporter", icon: Download, onSelect: () => onExport(user) },
                  !self && { label: "Supprimer", icon: Trash2, danger: true, onSelect: () => onDelete(user) },
                ]}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
