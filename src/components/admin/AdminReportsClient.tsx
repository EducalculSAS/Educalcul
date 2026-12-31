"use client";

import Emblem3D, { type EmblemKind } from "@/components/Emblem3D";
import type { fetchAdminReports } from "@/lib/adminReports";

type AdminReportsData = Awaited<ReturnType<typeof fetchAdminReports>>;
import { useState, useEffect, useCallback } from "react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import GlassButton from "@/components/ui/GlassButton";
import {
  MessageSquare, TrendingUp,
  BarChart2, UserPlus, Dumbbell, RefreshCw, Clock,
  Globe, MapPin,
} from "lucide-react";

const REFRESH_SEC = 60;

/** Rapports & analytics : la première capture arrive déjà chargée du
 * serveur ; l'auto-refresh (30s) et le bouton "Actualiser" restent des
 * allers-retours client, comme avant. */
export default function AdminReportsClient({ initialData }: { initialData: AdminReportsData }) {
  const [data, setData] = useState<AdminReportsData>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setRefreshing(true);
    try {
      const r = await fetch(`/api/admin/reports?t=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      setData(d);
      setLastUpdated(new Date());
      setError(null);
    } catch (e) {
      console.error("Failed to refresh reports:", e);
      setError("Échec du dernier rafraîchissement, les données affichées peuvent être obsolètes.");
    }
    finally { setRefreshing(false); }
  }, []);

  useEffect(() => {
    const auto = setInterval(() => { if (document.visibilityState === "visible") fetchData(); }, REFRESH_SEC * 1000);
    // (Plus de compte à rebours à la seconde : il redessinait toute la page,
    // graphiques compris, chaque seconde.)
    return () => clearInterval(auto);
  }, [fetchData]);

  if (!data) return <div className="p-6 text-red-500">Erreur de chargement.</div>;

  const { stats, charts, recent_activity, top_countries } = data;
  const maxCount = Math.max(...charts.registrations.map((r) => r.count), 1);

  const activityIcon = (type: string) => {
    if (type === "forum") return <MessageSquare size={14} />;
    if (type === "exercice") return <Dumbbell size={14} />;
    return <UserPlus size={14} />;
  };
  const activityColor = (type: string) => {
    if (type === "forum") return "bg-purple-100 text-purple-600";
    if (type === "exercice") return "bg-green-100 text-green-600";
    return "bg-blue-100 text-blue-600";
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={BarChart2}
        title="Rapports et statistiques"
        subtitle="Vue d'ensemble des performances et de l'activité"
        actions={
          <>
            {lastUpdated && (
              <div className="text-right hidden sm:block">
                <p className="text-xs text-gray-400 flex items-center gap-1 justify-end">
                  <Clock size={11} />
                  {lastUpdated.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                </p>
                <p className="text-xs text-gray-300">actualisation automatique toutes les {REFRESH_SEC} s</p>
              </div>
            )}
            <GlassButton size="sm" variant="outline" disabled={refreshing} onClick={() => fetchData()}>
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Actualiser</span>
            </GlassButton>
          </>
        }
      />

      {error && (
        <div className="bg-amber-50 border border-amber-200 text-amber-700 text-sm px-4 py-2.5 rounded-xl">
          {error}
        </div>
      )}

      {/* Stats row 1 — Utilisateurs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Utilisateurs" value={stats.total_users} sub={`+${stats.new_today} aujourd'hui`} emblem="family" />
        <StatCard title="Parents" value={stats.total_parents} sub={`+${stats.new_this_week} cette semaine`} emblem="profile" />
        <StatCard title="Élèves" value={stats.total_children} emblem="cap" />
        <StatCard title="Abonnés payants" value={stats.active_subs} emblem="card" />
      </div>

      {/* Stats row 2 — Contenu & activité */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Cours publiés" value={stats.total_courses} emblem="book" />
        <StatCard title="Exercices" value={stats.total_exercises} sub={`${stats.exercise_attempts} tentatives`} emblem="pencil" />
        <StatCard title="Quiz" value={stats.total_quizzes} sub={stats.avg_quiz_score !== null ? `Moy. ${stats.avg_quiz_score}/20` : "Aucune tentative"} emblem="quiz" />
        <StatCard title="Progressions cours" value={stats.course_progress} emblem="stairs" />
      </div>

      {/* Stats row 3 — Forum & parrainage */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Sujets forum" value={stats.forum_posts} emblem="chat" />
        <StatCard title="Commentaires forum" value={stats.forum_comments} emblem="mail" />
        <StatCard title="Codes parrainage" value={stats.parrainage_codes} emblem="gift" />
        <StatCard title="Utilisations parrainage" value={stats.parrainage_uses} emblem="tag" />
      </div>

      {/* ── Performance & Trafic ─────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-[rgba(197,161,72,0.25)] p-6">
        <h3 className="text-base font-bold text-[var(--greek-blue)] mb-5 flex items-center gap-2">
          <Emblem3D kind="globe" size={28} float={false} />
          Performance &amp; Trafic du site
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <PerfCard
            label="En ligne maintenant"
            value={stats.online_now}
            emblem="bell"
            sub="actifs < 5 min"
            pulse={stats.online_now > 0}
          />
          <PerfCard
            label="Actifs 24h"
            value={stats.active_24h}
            emblem="clock"
            sub={`${stats.total_users > 0 ? Math.round((stats.active_24h / stats.total_users) * 100) : 0}% des utilisateurs`}
          />
          <PerfCard
            label="Actifs 7 jours"
            value={stats.active_7d}
            emblem="calendar"
            sub={`${stats.total_users > 0 ? Math.round((stats.active_7d / stats.total_users) * 100) : 0}% des utilisateurs`}
          />
          <PerfCard
            label="Actifs 30 jours"
            value={stats.active_30d}
            emblem="trophy"
            sub={`${stats.total_users > 0 ? Math.round((stats.active_30d / stats.total_users) * 100) : 0}% des utilisateurs`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {/* Engagement rate */}
          <div className="bg-gray-50 rounded-2xl p-4 border border-[rgba(197,161,72,0.15)]">
            <p className="text-xs font-semibold text-gray-400 mb-3 flex items-center gap-1.5">
              <TrendingUp size={13} /> Taux d&apos;engagement
            </p>
            {[
              { label: "Rétention 24h", val: stats.total_users > 0 ? Math.round((stats.active_24h / stats.total_users) * 100) : 0, color: "bg-green-400" },
              { label: "Rétention 7j",  val: stats.total_users > 0 ? Math.round((stats.active_7d  / stats.total_users) * 100) : 0, color: "bg-blue-400"  },
              { label: "Rétention 30j", val: stats.total_users > 0 ? Math.round((stats.active_30d / stats.total_users) * 100) : 0, color: "bg-indigo-400"},
            ].map(({ label, val, color }) => (
              <div key={label} className="mb-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-bold text-gray-700">{val}%</span>
                </div>
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${Math.min(val, 100)}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Autres métriques */}
          <div className="bg-gray-50 rounded-2xl p-4 border border-[rgba(197,161,72,0.15)]">
            <p className="text-xs font-semibold text-gray-400 mb-3 flex items-center gap-1.5">
              <Globe size={13} /> Métriques globales
            </p>
            <div className="space-y-2.5">
              {[
                { label: "Abonnés payants", value: stats.active_subs, total: stats.total_users, color: "text-green-600" },
                { label: "Avec position estimée", value: stats.users_with_gps, total: stats.total_users, color: "text-blue-600" },
                { label: "Comptes suspendus", value: stats.banned_users, total: stats.total_users, color: "text-red-500" },
              ].map(({ label, value, total, color }) => (
                <div key={label} className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">{label}</span>
                  <span className={`font-bold ${color}`}>
                    {value} <span className="text-gray-400 font-normal">/ {total}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top pays */}
          <div className="bg-gray-50 rounded-2xl p-4 border border-[rgba(197,161,72,0.15)]">
            <p className="text-xs font-semibold text-gray-400 mb-3 flex items-center gap-1.5">
              <MapPin size={13} /> Top pays
            </p>
            {top_countries && top_countries.length > 0 ? (
              <div className="space-y-2">
                {top_countries.map((c, i) => {
                  const pct = stats.total_users > 0 ? Math.round((c.count / stats.total_users) * 100) : 0;
                  return (
                    <div key={c.country} className="flex items-center gap-2 text-xs">
                      <span className="text-gray-400 w-4 shrink-0">{i + 1}.</span>
                      <span className="flex-1 text-gray-700 font-medium truncate">{c.country}</span>
                      <span className="text-gray-500 shrink-0">{c.count}</span>
                      <div className="w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden shrink-0">
                        <div className="h-full bg-[var(--greek-blue)] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-400 italic">Aucune donnée géographique</p>
            )}
          </div>
        </div>
      </div>

      {/* Chart + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Bar chart — inscriptions par semaine */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-[rgba(197,161,72,0.25)]">
          <h3 className="text-base font-bold text-[var(--greek-blue)] mb-6 flex items-center gap-2">
            <Emblem3D kind="target" size={28} float={false} />
            Inscriptions : 8 dernières semaines
          </h3>
          <div className="flex items-end gap-2 h-48">
            {charts.registrations.map((item, i) => {
              const heightPct = maxCount > 0 ? Math.max((item.count / maxCount) * 100, item.count > 0 ? 4 : 1) : 1;
              const label = new Date(item.date).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit" });
              return (
                <div key={i} className="flex flex-col items-center flex-1 group">
                  <div className="relative w-full flex flex-col justify-end" style={{ height: "180px" }}>
                    {item.count > 0 && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs py-0.5 px-1.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {item.count}
                      </div>
                    )}
                    <div
                      className="w-full rounded-t-md bg-[var(--greek-blue)]/20 group-hover:bg-[var(--greek-blue)] transition-colors"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-gray-400 mt-1.5 font-medium">{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent activity */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-[rgba(197,161,72,0.25)]">
          <h3 className="text-base font-bold text-[var(--greek-blue)] mb-4 flex items-center gap-2">
            <Emblem3D kind="stairs" size={28} float={false} />
            Activité récente
          </h3>
          <div className="space-y-3">
            {recent_activity.length > 0 ? recent_activity.map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-[rgba(197,161,72,0.25)]">
                <div className={`p-1.5 rounded-lg shrink-0 ${activityColor(item.type)}`}>
                  {activityIcon(item.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{item.description}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {item.type} · {new Date(item.timestamp).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            )) : (
              <p className="text-gray-400 text-sm italic py-4 text-center">Aucune activité récente.</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

function StatCard({ title, value, sub, emblem }: { title: string; value: number; sub?: string; emblem: EmblemKind }) {
  return (
    <div className="bg-white p-4 sm:p-5 rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <Emblem3D kind={emblem} size={44} float={false} />
        <span className="text-2xl font-bold text-[var(--greek-blue)]">{value}</span>
      </div>
      <p className="text-xs font-semibold text-gray-500">{title}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function PerfCard({ label, value, emblem, sub, pulse }: {
  label: string; value: number; emblem: EmblemKind; sub?: string; pulse?: boolean;
}) {
  return (
    <div className="bg-gray-50 rounded-2xl p-4 border border-[rgba(197,161,72,0.15)]">
      <div className="flex items-center justify-between mb-1">
        <Emblem3D kind={emblem} size={36} float={false} />
        <div className="flex items-center gap-1.5">
          {pulse && value > 0 && (
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
            </span>
          )}
          <span className="text-2xl font-bold text-[var(--greek-blue)]">{value}</span>
        </div>
      </div>
      <p className="text-xs font-semibold text-gray-600 mt-1">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}
