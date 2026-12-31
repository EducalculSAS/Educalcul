"use client";

import MathText from "@/components/MathText";
import { getLevelLabel } from "@/lib/constants";
import Emblem3D, { type EmblemKind } from "@/components/Emblem3D";
import type { fetchAdminStats } from "@/lib/adminStats";

type AdminStatsData = Awaited<ReturnType<typeof fetchAdminStats>>;
import AvatarWithBorder from "@/components/AvatarWithBorder";
import { useState, useCallback } from "react";
import { Shield, ChevronRight } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import Link from "@/components/AppLink";
import GlassButton from "@/components/ui/GlassButton";
import { formatParisDayMonth } from "@/lib/parisDate";
import { useVisiblePolling } from "@/lib/useVisiblePolling";

const ROLE_LABEL: Record<string, string> = { parent: "Parent", child: "Élève", admin: "Admin" };
const ROLE_COLOR: Record<string, string> = {
  parent: "bg-blue-100 text-blue-700",
  child:  "bg-green-100 text-green-700",
  admin:  "bg-red-100 text-red-700",
};
const STATUS_COLOR: Record<string, string> = {
  published: "bg-green-100 text-green-700",
  draft:     "bg-gray-100 text-gray-500",
};

/** Tableau de bord admin : les stats initiales arrivent déjà chargées du serveur. */
export default function AdminDashboardClient({ initialData }: { initialData: AdminStatsData }) {
  const [data, setData] = useState<AdminStatsData>(initialData);

  // Relu tout seul tant que l'onglet est visible.
  const load = useCallback(async () => {
    const res = await fetch("/api/admin/stats", { cache: "no-store" }).catch(() => null);
    const next = res?.ok ? await res.json().catch(() => null) : null;
    if (next) setData(next);
  }, []);
  useVisiblePolling(load, 60000);

  if (!data) return <div className="p-6 text-red-500">Erreur de chargement.</div>;

  const { counts, recent } = data;

  return (
    <div className="space-y-6">

      <AdminPageHeader
        icon={Shield}
        title="Tableau de bord"
        subtitle="Vue d'ensemble de la plateforme"
      />

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Utilisateurs" value={counts.users} sub={`+${counts.new_users_week} cette semaine`} icon="family" href="/admin/users" />
        <StatCard title="Abonnés payants" value={counts.active_subscriptions} icon="card" href="/admin/subscriptions" />
        <StatCard title="Cours" value={counts.published_courses} icon="book" href="/admin/courses" />
        <StatCard title="Exercices" value={counts.exercises} icon="calculator" href="/admin/exercises" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Quiz" value={counts.quizzes} icon="quiz" href="/admin/quizzes" />
        <StatCard title="Tickets ouverts" value={counts.open_tickets} icon="inbox" href="/admin/support" alert={counts.open_tickets > 0} />
        <StatCard title="Signalements" value={counts.pending_reports} icon="alert" href="/admin/forum" alert={counts.pending_reports > 0} />
        <StatCard title="Rapports" value="→" icon="target" href="/admin/reports" />
      </div>

      {/* Recent data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Recent users */}
        <div className="bg-white rounded-[20px] shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="font-bold text-[var(--greek-blue)] flex items-center gap-2">
              <Emblem3D kind="family" size={28} float={false} />
              Derniers inscrits
            </h2>
            <GlassButton href="/admin/users" variant="outline" size="sm">
              Voir tout <ChevronRight size={12} />
            </GlassButton>
          </div>
          <div className="divide-y divide-gray-50">
            {recent.users.length === 0 && (
              <p className="text-gray-400 text-sm italic p-6 text-center">Aucun utilisateur.</p>
            )}
            {recent.users.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-6 py-3 hover:bg-gray-50 transition-colors">
                <AvatarWithBorder avatar={u.avatar} equippedBorder={u.equipped_border} name={`${u.first_name ?? ""} ${u.last_name ?? ""}`} size="sm" label="" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">
                    {u.first_name} {u.last_name}
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatParisDayMonth(u.created_at, { time: true })}
                  </p>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${ROLE_COLOR[u.role] ?? "bg-gray-100 text-gray-600"}`}>
                  {ROLE_LABEL[u.role] ?? u.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent courses */}
        <div className="bg-white rounded-[20px] shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="font-bold text-[var(--greek-blue)] flex items-center gap-2">
              <Emblem3D kind="book" size={28} float={false} />
              Cours récents
            </h2>
            <GlassButton href="/admin/courses" variant="outline" size="sm">
              Gérer <ChevronRight size={12} />
            </GlassButton>
          </div>
          <div className="divide-y divide-gray-50">
            {recent.courses.length === 0 && (
              <p className="text-gray-400 text-sm italic p-6 text-center">Aucun cours.</p>
            )}
            {recent.courses.map((c) => (
              <div key={c.id} className="flex items-center gap-3 px-6 py-3 hover:bg-gray-50 transition-colors">
                <Emblem3D kind="book" size={34} float={false} className="shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate"><MathText text={c.title} /></p>
                  <p className="text-xs text-gray-400">{c.subject} · {c.level ? getLevelLabel(c.level) : "niveau non précisé"}</p>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[c.status] ?? "bg-gray-100 text-gray-500"}`}>
                  {c.status === "published" ? "Publié" : "Brouillon"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent forum posts */}
        <div className="bg-white rounded-[20px] shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="font-bold text-[var(--greek-blue)] flex items-center gap-2">
              <Emblem3D kind="chat" size={28} float={false} />
              Derniers sujets du forum
            </h2>
            <GlassButton href="/admin/forum" variant="outline" size="sm">
              Modérer <ChevronRight size={12} />
            </GlassButton>
          </div>
          <div className="divide-y divide-gray-50">
            {recent.forum_posts.length === 0 && (
              <p className="text-gray-400 text-sm italic p-6 text-center">Aucun post.</p>
            )}
            {recent.forum_posts.map((p) => (
              <div key={p.id} className="flex items-center gap-3 px-6 py-3 hover:bg-gray-50 transition-colors">
                <Emblem3D kind="chat" size={34} float={false} className="shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate"><MathText text={p.title} /></p>
                  <p className="text-xs text-gray-400">
                    {p.author?.first_name ?? "?"} {p.author?.last_name ?? ""} ·{" "}
                    {formatParisDayMonth(p.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

function StatCard({ title, value, sub, icon, href, alert }: {
  title: string; value: number | string; sub?: string;
  icon: EmblemKind; href: string; alert?: boolean;
}) {
  return (
    // Même carte que DashboardTile : un verre de bouton sur une aussi grande surface devient gris.
    <Link
      href={href}
      className={`block h-full rounded-[20px] p-5 border shadow-sm hover:shadow-xl active:scale-[0.98] transition-[scale,box-shadow] duration-300 ${alert ? "bg-red-50 border-red-200" : "bg-white border-[rgba(197,161,72,0.25)]"}`}
    >
      <div className="flex items-center justify-between w-full mb-3">
        <Emblem3D kind={icon} size={40} float={false} />
        <span className="text-2xl font-bold text-[var(--greek-blue)]">{value}</span>
      </div>
      <p className="text-sm font-semibold text-gray-600">{title}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </Link>
  );
}
