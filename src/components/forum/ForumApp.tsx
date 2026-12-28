"use client";

import GlassCloseButton from "@/components/ui/GlassCloseButton";
import GlassChoice from "@/components/ui/GlassChoice";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Megaphone, Plus, Search, Settings2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import {
  AUDIENCE_LABELS, type ForumCategory, type ForumFilter, type ForumRole, type ForumSort, type ForumThread,
} from "@/lib/forumTypes";
import { forumApi } from "./forumApi";
import { useToast } from "@/components/Toast";
import { useForumList } from "./useForumList";
import { EmptyState, TopicCard } from "./TopicCard";
import ForumThreadView from "./ForumThreadView";
import NewTopicDialog from "./NewTopicDialog";
import CategoryManager from "./CategoryManager";

export type { ForumRole };

const FILTERS: { id: ForumFilter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "following", label: "Suivis" },
  { id: "mine", label: "Mes sujets" },
  { id: "unanswered", label: "Sans réponse" },
  { id: "solved", label: "Résolus" },
];

/** Libellés courts, téléphone uniquement : les 5 options doivent tenir sur une ligne. */
const SHORT_FILTER_LABELS: Partial<Record<ForumFilter, string>> = {
  mine: "Miens",
  unanswered: "Sans rép.",
};

const SORTS: { id: ForumSort; label: string }[] = [
  { id: "activity", label: "Activité récente" },
  { id: "new", label: "Nouveaux sujets" },
  { id: "popular", label: "Populaires" },
];

/**
 * Forum — un seul composant pour les trois espaces (élève, parent, admin).
 * Tout l'état de navigation vit dans l'URL (`?t=` sujet, `?c=` catégorie,
 * `?q=` recherche, `?f=` filtre, `?s=` tri) : chaque vue a son lien, le
 * bouton retour du navigateur marche, et les notifications ouvrent le bon
 * sujet. Les anciens liens (`?view=thread&postId=`) restent compris.
 */
export default function ForumApp({ role }: { role: ForumRole }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const threadId = Number(sp.get("t") || sp.get("postId")) || null;
  const categoryId = Number(sp.get("c") || sp.get("categoryId")) || null;
  const q = sp.get("q") || "";
  const filter = (FILTERS.some((f) => f.id === sp.get("f")) ? sp.get("f") : "all") as ForumFilter;
  const sort = (SORTS.some((s) => s.id === sp.get("s")) ? sp.get("s") : "activity") as ForumSort;

  const setParams = useCallback(
    (patch: Record<string, string | number | null>, { replace = false } = {}) => {
      const next = new URLSearchParams(sp.toString());
      ["view", "postId", "categoryId", "categoryName"].forEach((k) => next.delete(k));
      Object.entries(patch).forEach(([k, v]) => (v === null || v === "" ? next.delete(k) : next.set(k, String(v))));
      const url = next.toString() ? `${pathname}?${next}` : pathname;
      // Historique du navigateur : Next suit l'adresse sans redemander la page au serveur.
      if (replace) window.history.replaceState(null, "", url);
      else window.history.pushState(null, "", url);
    },
    [pathname, sp],
  );

  const toast = useToast();
  const [categories, setCategories] = useState<ForumCategory[]>([]);
  const [search, setSearch] = useState(q);
  const [composerOpen, setComposerOpen] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  // Sujets déjà ouverts : réaffichés tout de suite, puis relus.
  const [threadCache] = useState(() => new Map<number, ForumThread>());

  const loadCategories = useCallback(() => {
    forumApi.categories().then(setCategories).catch(() => {});
  }, []);
  useEffect(loadCategories, [loadCategories]);

  const { page, items, stale, error, loadingMore, reload, loadMore, hide, unhide } =
    useForumList({ categoryId, q, filter, sort }, !threadId);

  // Recherche : appliquée 350 ms après la dernière frappe.
  useEffect(() => setSearch(q), [q]);
  useEffect(() => {
    if (search === q) return;
    const t = setTimeout(() => setParams({ q: search.trim() || null }, { replace: true }), 350);
    return () => clearTimeout(t);
  }, [search, q, setParams]);

  const currentCategory = useMemo(() => categories.find((c) => c.id === categoryId) ?? null, [categories, categoryId]);
  const totalPosts = useMemo(() => categories.reduce((n, c) => n + c.post_count, 0), [categories]);
  const returnTo = useMemo(() => (sp.toString() ? `${pathname}?${sp}` : pathname), [pathname, sp]);

  const deletePost = (id: number) => {
    hide(id);
    setParams({ t: null }, { replace: true });
    forumApi
      .deletePost(id)
      .then(() => {
        threadCache.delete(id);
        toast.success("Sujet supprimé.");
        loadCategories();
      })
      .catch((e: Error) => {
        unhide(id);
        toast.error(e.message);
      });
  };

  if (threadId) {
    return (
      <ForumThreadView
        role={role}
        postId={threadId}
        cache={threadCache}
        returnTo={returnTo}
        onBack={() => (window.history.length > 1 ? router.back() : setParams({ t: null }))}
        onDelete={() => deletePost(threadId)}
      />
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
      {/* ── Catégories ── */}
      <aside className="min-w-0 lg:sticky lg:top-[calc(var(--nav-h)+1rem)]">
        <div className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-3">
          <div className="flex items-center justify-between px-2 pt-1 pb-2">
            <p className="text-xs font-bold text-[var(--greek-bronze)]">Catégories</p>
            {role === "admin" && (
              <GlassButton onClick={() => setManagerOpen(true)} variant="ghost" size="sm">
                <Settings2 className="w-3.5 h-3.5" /> Gérer
              </GlassButton>
            )}
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto overflow-y-hidden lg:overflow-visible -mx-1 -my-1 px-1 py-1 lg:my-0 lg:py-0" aria-label="Catégories du forum">
            <CategoryButton active={!categoryId} onClick={() => setParams({ c: null })} label="Tous les sujets" count={totalPosts} color={null} />
            {categories.map((c) => (
              <CategoryButton
                key={c.id}
                active={categoryId === c.id}
                onClick={() => setParams({ c: c.id })}
                label={c.name}
                count={c.post_count}
                color={c.color}
                locked={c.admin_only}
                audience={role === "admin" && c.audience !== "tous" ? AUDIENCE_LABELS[c.audience] : undefined}
              />
            ))}
          </nav>
        </div>
      </aside>

      {/* ── Sujets ── */}
      <section className="min-w-0 space-y-4">
        <div className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Rechercher dans le forum</span>
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un sujet, une notion…"
                className="w-full pl-10 pr-9 py-2.5 rounded-full border border-[rgba(197,161,72,0.3)] bg-[var(--greek-cream)]/60 text-sm outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/25"
              />
              {search && (
                <GlassCloseButton size="sm" className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setSearch("")} aria-label="Effacer la recherche" />
              )}
            </label>
            <GlassButton variant="navy" size="sm" onClick={() => setComposerOpen(true)}>
              <Plus className="w-4 h-4" /> Nouveau sujet
            </GlassButton>
          </div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <GlassSegmentedControl
              size="sm"
              nowrap
              className="!w-full md:!w-fit [&_button]:flex-1 md:[&_button]:flex-none [&_button]:!px-1 [&_button]:!text-[10px] sm:[&_button]:!px-3.5 sm:[&_button]:!text-xs"
              value={filter}
              onChange={(v) => setParams({ f: v === "all" ? null : v })}
              options={FILTERS.map((f) => ({
                id: f.id,
                label: SHORT_FILTER_LABELS[f.id] ? (
                  <>
                    <span className="sm:hidden">{SHORT_FILTER_LABELS[f.id]}</span>
                    <span className="hidden sm:inline">{f.label}</span>
                  </>
                ) : f.label,
              }))}
            />
            <select
              aria-label="Trier les sujets"
              value={sort}
              onChange={(e) => setParams({ s: e.target.value === "activity" ? null : e.target.value })}
              className="text-sm py-2 pl-3 pr-9 rounded-full md:w-48"
            >
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </div>

        {currentCategory?.description && (
          <p className="text-sm text-[var(--text-muted)] px-2">{currentCategory.description}</p>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl px-4 py-3 text-sm flex items-center justify-between gap-3">
            {error}
            <GlassButton variant="ghost" size="sm" onClick={reload}>Réessayer</GlassButton>
          </div>
        )}

        {!page ? (error ? null : (
          <div className="space-y-3" aria-busy="true" aria-label="Chargement des sujets">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] p-5 animate-pulse">
                <div className="h-4 w-2/3 bg-gray-100 rounded mb-3" />
                <div className="h-3 w-full bg-gray-100 rounded mb-2" />
                <div className="h-3 w-1/2 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        )) : items.length === 0 ? (
          <EmptyState filter={page.filter} q={page.q} onCreate={() => setComposerOpen(true)} />
        ) : (
          <ul className="space-y-3">
            {items.map((p) => (
              <li key={p.id}>
                <TopicCard post={p} role={role} returnTo={returnTo} showCategory={!page.categoryId} onOpen={() => setParams({ t: p.id })} />
              </li>
            ))}
          </ul>
        )}

        {page?.hasMore && !stale && (
          <div className="flex justify-center pt-2">
            <GlassButton variant="outline" size="sm" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? "Chargement…" : "Voir plus de sujets"}
            </GlassButton>
          </div>
        )}
      </section>

      {composerOpen && (
        <NewTopicDialog
          role={role}
          categories={categories}
          defaultCategoryId={categoryId}
          onClose={() => setComposerOpen(false)}
          onCreated={(id) => {
            setComposerOpen(false);
            loadCategories();
            setParams({ t: id });
          }}
        />
      )}
      {managerOpen && (
        <CategoryManager
          categories={categories}
          onClose={() => setManagerOpen(false)}
          onReorder={setCategories}
          onChanged={() => {
            loadCategories();
            reload();
          }}
        />
      )}
    </div>
  );
}

function CategoryButton({
  active, onClick, label, count, color, locked, audience,
}: {
  active: boolean; onClick: () => void; label: string; count: number; color: string | null; locked?: boolean; audience?: string;
}) {
  return (
    <GlassChoice
      onClick={onClick}
      aria-current={active ? "page" : undefined} tone={active ? "soft" : "idle"} className={`shrink-0 lg:w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-left ${active ? "font-semibold" : ""}`}>
      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color || "var(--greek-gold)" }} />
      <span className="flex-1 font-medium whitespace-nowrap lg:whitespace-normal">{label}</span>
      {locked && <Megaphone className="w-3.5 h-3.5 shrink-0 text-[var(--greek-bronze)]" aria-label="Publication réservée à l'équipe" />}
      {audience && <span className="text-[10px] font-semibold shrink-0 text-[var(--text-muted)]">{audience}</span>}
      <span className="text-xs tabular-nums shrink-0 text-[var(--text-muted)]">{count}</span>
    </GlassChoice>
  );
}
