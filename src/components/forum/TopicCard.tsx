import Emblem3D from "@/components/Emblem3D";
import { CheckMarkIcon } from "@/components/ui/CheckMark";
import GlassButton from "@/components/ui/GlassButton";
import { Eye, Heart, Lock, MessageCircle, Pin, Plus, Sparkles } from "lucide-react";
import { relativeTime } from "@/lib/relativeTime";
import type { ForumFilter, ForumPostSummary, ForumRole } from "@/lib/forumTypes";
import { AuthorLine, CategoryPill } from "./ForumBits";

export function TopicCard({
  post, role, returnTo, showCategory, onOpen,
}: {
  post: ForumPostSummary; role: ForumRole; returnTo: string; showCategory: boolean; onOpen: () => void;
}) {
  return (
    <article
      className={`group bg-white rounded-[20px] border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all p-5 cursor-pointer ${
        post.is_pinned ? "border-[var(--greek-gold)]/60" : "border-[rgba(197,161,72,0.25)]"
      }`}
      onClick={onOpen}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          {post.is_pinned && <StatusTag icon={Pin} label="Épinglé" tone="gold" />}
          {post.solved && <StatusTag icon={CheckMarkIcon} label="Résolu" tone="green" />}
          {post.is_locked && <StatusTag icon={Lock} label="Verrouillé" tone="gray" />}
          {showCategory && post.category && <CategoryPill name={post.category.name} color={post.category.color} />}
        </div>
        <span className="text-xs text-[var(--text-muted)] shrink-0" title="Dernière activité">{relativeTime(post.last_activity_at)}</span>
      </div>
      <h3 className="font-bold text-[var(--greek-blue)] text-lg leading-snug mb-1 line-clamp-2 [overflow-wrap:anywhere] group-hover:underline decoration-[var(--greek-gold)] underline-offset-4">
        <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(); }} className="text-left">
          {post.title}
        </button>
      </h3>
      {post.excerpt && <p className="text-sm text-[var(--text-muted)] line-clamp-2 mb-4 [overflow-wrap:anywhere]">{post.excerpt}</p>}
      <div className="flex items-center justify-between gap-3 flex-wrap" onClick={(e) => e.stopPropagation()}>
        <AuthorLine author={post.author} date={post.created_at} viewerRole={role} returnTo={returnTo} size="sm" />
        <div className="flex items-center gap-4 text-xs text-[var(--text-muted)]">
          <Stat icon={MessageCircle} value={post.comment_count} label="réponses" highlight={post.comment_count === 0 ? "Sans réponse" : undefined} />
          <Stat icon={Heart} value={post.like_count} label="j'aime" />
          <Stat icon={Eye} value={post.view_count} label="vues" />
        </div>
      </div>
    </article>
  );
}

function StatusTag({ icon: Icon, label, tone }: { icon: typeof Pin; label: string; tone: "gold" | "green" | "gray" }) {
  const cls = {
    gold: "bg-[rgba(197,161,72,0.15)] text-[var(--greek-bronze)]",
    green: "bg-emerald-50 text-emerald-700",
    gray: "bg-gray-100 text-gray-600",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>
      <Icon className="w-3 h-3" aria-hidden="true" /> {label}
    </span>
  );
}

function Stat({ icon: Icon, value, label, highlight }: { icon: typeof Pin; value: number; label: string; highlight?: string }) {
  if (highlight) {
    return <span className="inline-flex items-center gap-1 font-semibold text-[var(--greek-bronze)]"><Sparkles className="w-3.5 h-3.5" /> {highlight}</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 tabular-nums" title={`${value} ${label}`}>
      <Icon className="w-3.5 h-3.5" aria-hidden="true" /> {value}
    </span>
  );
}

export function EmptyState({ filter, q, onCreate }: { filter: ForumFilter; q: string; onCreate: () => void }) {
  const text = q
    ? `Aucun sujet ne correspond à « ${q} ».`
    : filter === "following"
      ? "Tu ne suis encore aucun sujet. Ouvre un sujet et clique sur « Suivre » pour être prévenu des réponses."
      : filter === "mine"
        ? "Tu n'as pas encore créé de sujet."
        : filter === "unanswered"
          ? "Tous les sujets ont reçu une réponse."
          : filter === "solved"
            ? "Aucun sujet résolu pour l'instant."
            : "Aucun sujet ici pour l'instant. Lance la discussion.";
  return (
    <div className="bg-white rounded-[20px] border border-dashed border-[rgba(197,161,72,0.4)] p-10 text-center">
      <Emblem3D kind="chat" size={72} className="mx-auto mb-3" />
      <p className="text-[var(--text-muted)] mb-5 max-w-md mx-auto">{text}</p>
      <GlassButton variant="navy" size="sm" onClick={onCreate}>
        <Plus className="w-4 h-4" /> Créer un sujet
      </GlassButton>
    </div>
  );
}
