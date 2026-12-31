"use client";

import { useRouter } from "next/navigation";
import { Baby, Ban, Download, Eye, Loader2, MapPin, Shield, Trash2, User as UserIcon, XCircle } from "lucide-react";
import Link from "@/components/AppLink";
import AvatarWithBorder from "@/components/AvatarWithBorder";
import CheckMark from "@/components/ui/CheckMark";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { getLevelLabel } from "@/lib/constants";
import { isOnline, type User } from "./types";

const roleBadge = (role: string) => {
  if (role === "admin") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700"><Shield className="w-3 h-3" />Admin</span>;
  if (role === "parent") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700"><UserIcon className="w-3 h-3" />Parent</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700"><Baby className="w-3 h-3" />Élève</span>;
};

const statusBadge = (status: string) => {
  if (status === "active") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700"><CheckMark className="w-3 h-3" />Actif</span>;
  if (status === "inactive") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700"><XCircle className="w-3 h-3" />Inactif</span>;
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

  return (
    <div className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] overflow-hidden">
      <div className="overflow-x-auto overflow-y-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-[rgba(197,161,72,0.25)]">
            <tr>
              {["Utilisateur", "Email", "Rôle", "Statut", "Dernière activité", "Actions"].map(h => (
                <th key={h} className={`px-3 sm:px-5 py-3 text-xs font-semibold text-gray-600 ${h === "Actions" ? "text-right" : "text-left"} ${h === "Email" || h === "Dernière activité" ? "hidden md:table-cell" : ""}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filteredUsers.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-gray-400">Aucun utilisateur trouvé</td></tr>
            ) : filteredUsers.map(user => {
              const online = isOnline(user);
              return (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-3 sm:px-5 py-4">
                    <div className="flex items-center gap-3 min-w-[11rem]">
                      <AvatarWithBorder
                        avatar={user.avatar}
                        equippedBorder={user.equipped_border}
                        name={`${user.first_name ?? ""} ${user.last_name ?? ""}`}
                        size="sm"
                        online={online}
                        label=""
                      />
                      <div className="min-w-0">
                        <Link href={`/admin/users/detail?id=${user.id}`} className="font-semibold text-gray-800 hover:text-[var(--greek-blue)] hover:underline text-left">{user.first_name} {user.last_name}</Link>
                        {/* Téléphone : l'email passe sous le nom, la colonne Email est masquée. */}
                        <div className="md:hidden text-xs text-gray-500 break-all">{user.email}</div>
                        {familyLine(user) && <div className="text-xs text-gray-500">{familyLine(user)}</div>}
                        {user.last_login_city && <div className="text-xs text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{user.last_login_city}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="hidden md:table-cell px-5 py-4 text-gray-500">{user.email}</td>
                  <td className="px-3 sm:px-5 py-4">{roleBadge(user.role)}</td>
                  <td className="px-3 sm:px-5 py-4">{statusBadge(user.status)}</td>
                  <td className="hidden md:table-cell px-5 py-4 text-xs text-gray-400">
                    {user.last_active_at ? online
                      ? <span className="text-green-600 font-semibold">En ligne</span>
                      : new Date(user.last_active_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
                      : "Jamais"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1 justify-end">
                      <GlassIconButton
                        icon={Eye}
                        color="navy"
                        size="sm"
                        onClick={() => router.push(`/admin/users/detail?id=${user.id}`)}
                        aria-label="Voir le profil"
                      />
                      <GlassIconButton
                        icon={Download}
                        color="gold"
                        size="sm"
                        onClick={() => onExport(user)}
                        aria-label="Exporter"
                      />
                      {user.auth_id !== currentAuthId && (<>
                      <GlassIconButton
                        icon={Ban}
                        color={user.status === "inactive" ? "green" : "orange"}
                        size="sm"
                        onClick={() => onBan(user)}
                        aria-label={user.status === "inactive" ? "Réactiver" : "Bannir"}
                      />
                      <GlassIconButton
                        icon={Trash2}
                        color="red"
                        size="sm"
                        onClick={() => onDelete(user)}
                        aria-label="Supprimer"
                      />
                      </>)}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
