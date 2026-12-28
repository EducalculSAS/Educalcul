"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import { Download, Plus, Search, Users } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import GlassButton from "@/components/ui/GlassButton";
import { getAdminCache, setAdminCache, invalidateAdminCache } from "@/lib/adminCache";
import { supabase } from "@/lib/supabaseClient";
import { useVisiblePolling } from "@/lib/useVisiblePolling";
import BanUserModal from "./users/BanUserModal";
import CreateUserModal from "./users/CreateUserModal";
import DeleteUserModal from "./users/DeleteUserModal";
import ExportUsersModal from "./users/ExportUsersModal";
import UsersMapCard from "./users/UsersMapCard";
import UsersTable from "./users/UsersTable";
import type { PlanOption, User } from "./users/types";

// Au niveau du module : un composant créé dans le rendu serait recréé (et son état perdu) à chaque affichage.
// Panneaux repliés par défaut : leur code (dont l'affichage des formules) ne se charge qu'au besoin.
const GradePromotionPanel = dynamic(() => import("@/components/admin/GradePromotionPanel"), { ssr: false });
const PlacementQuizPanel = dynamic(() => import("@/components/admin/PlacementQuizPanel"), { ssr: false });

/** Gestion des utilisateurs : la liste initiale (non filtrée) arrive déjà
 * chargée du serveur ; changer de filtre rôle/statut, le rafraîchissement
 * silencieux de la présence et toutes les mutations restent des
 * allers-retours client. */
export default function AdminUsersClient({
  initialUsers,
  plans = [],
}: {
  initialUsers: User[];
  plans?: PlanOption[];
}) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentAuthId, setCurrentAuthId] = useState<string>("");
  const isFirstRender = useRef(true);

  const [exportTarget, setExportTarget] = useState<User[] | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [banTarget, setBanTarget] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
    } else {
      fetchUsers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter, statusFilter]);

  // Statut « en ligne » : toutes les 60 s (onglet visible), on ne recharge que
  // les comptes actifs dans les 15 dernières minutes et on les fusionne — avant,
  // TOUTE la liste était retéléchargée toutes les 30 s.
  const refreshPresence = useCallback(async () => {
    const res = await fetch("/api/admin/users?recent=1").catch(() => null);
    if (!res?.ok) return;
    const recent = await res.json().catch(() => []);
    if (!Array.isArray(recent) || recent.length === 0) return;
    const byId = new Map(recent.map((u: User) => [u.id, u]));
    setUsers((prev) => prev.map((u) => (byId.has(u.id) ? { ...u, ...byId.get(u.id) } : u)));
  }, []);
  useVisiblePolling(refreshPresence, 60000);

  useEffect(() => {
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) setCurrentAuthId(user.id);
      } catch {}
    })();
  }, []);

  async function fetchUsers(silent = false) {
    const cacheKey = `users:${roleFilter}:${statusFilter}`;
    const cached = getAdminCache<User[]>(cacheKey);
    if (!silent) {
      if (cached) { setUsers(cached); setLoading(false); }
      else setLoading(true);
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { if (!silent && !cached) setLoading(false); return; }
    let url = `/api/admin/users?userId=${session.user.id}`;
    if (roleFilter !== "all") url += `&role=${roleFilter}`;
    if (statusFilter !== "all") url += `&status=${statusFilter}`;
    const res = await fetch(url);
    const data = await res.json();
    const list = Array.isArray(data) ? data : [];
    setUsers(list);
    setAdminCache(cacheKey, list);
    if (!silent) setLoading(false);
  }

  /** Après une création, un bannissement ou une suppression : la liste en cache est périmée. */
  const reload = () => {
    invalidateAdminCache("users:");
    fetchUsers(true);
  };

  const filteredUsers = users.filter(u => {
    const s = searchTerm.toLowerCase();
    return (u.first_name?.toLowerCase() || "").includes(s) || (u.last_name?.toLowerCase() || "").includes(s) || (u.email?.toLowerCase() || "").includes(s);
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Users}
        title="Gestion des utilisateurs"
        subtitle="Gérez les comptes parents, élèves et administrateurs"
        actions={
          <>
            <GlassButton
              size="sm"
              variant="outline"
              onClick={() => setExportTarget(filteredUsers)}
            >
              <Download size={16} />
              <span className="hidden sm:inline">Exporter</span>
            </GlassButton>
            <GlassButton
              size="sm"
              variant="navy"
              onClick={() => setShowFormModal(true)}
            >
              <Plus size={18} /> <span className="hidden sm:inline">Nouvel utilisateur</span><span className="sm:hidden">Nouveau</span>
            </GlassButton>
          </>
        }
      />

      <UsersMapCard users={users} currentAuthId={currentAuthId} />

      {/* Filters */}
      <div className="bg-white p-4 rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Rechercher par nom, email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/20" />
          </div>
          <div className="flex flex-wrap md:flex-nowrap gap-2">
            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="grow px-4 py-2 bg-gray-50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/20">
              <option value="all">Tous les rôles</option>
              <option value="admin">Admin</option><option value="parent">Parent</option><option value="child">Élève</option>
            </select>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="grow px-4 py-2 bg-gray-50 border-none rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/20">
              <option value="all">Tous les statuts</option>
              <option value="active">Actif</option><option value="inactive">Inactif</option>
            </select>
          </div>
        </div>
      </div>

      <UsersTable
        users={users}
        filteredUsers={filteredUsers}
        loading={loading}
        onExport={(user) => setExportTarget([user])}
        onBan={setBanTarget}
        onDelete={setDeleteTarget}
      />

      <GradePromotionPanel onChanged={reload} />
      <PlacementQuizPanel />

      {exportTarget && (
        <ExportUsersModal
          users={exportTarget}
          title={exportTarget.length === 1
            ? `Profil de ${exportTarget[0].first_name} ${exportTarget[0].last_name}`
            : `${exportTarget.length} utilisateurs sélectionnés`}
          onClose={() => setExportTarget(null)}
        />
      )}
      {showFormModal && (
        <CreateUserModal
          currentAuthId={currentAuthId}
          plans={plans}
          onClose={() => setShowFormModal(false)}
          onCreated={reload}
        />
      )}
      {banTarget && (
        <BanUserModal
          user={banTarget}
          onClose={() => setBanTarget(null)}
          onDone={(status) => {
            setUsers((prev) => prev.map((u) => (u.id === banTarget.id ? { ...u, status } : u)));
            reload();
          }}
        />
      )}
      {deleteTarget && (
        <DeleteUserModal
          user={deleteTarget}
          currentAuthId={currentAuthId}
          onClose={() => setDeleteTarget(null)}
          onDeleted={(id) => setUsers((prev) => prev.filter((u) => u.id !== id))}
          onDone={() => invalidateAdminCache("users:")}
        />
      )}
    </div>
  );
}
