"use client";

import CheckMark, { CheckMarkIcon } from "@/components/ui/CheckMark";
import Emblem3D from "@/components/Emblem3D";
import { useRef, useState } from "react";
import { ArrowLeft, Bell, BellOff, Flag, Link2, Lock, LockOpen, Pencil, Pin, PinOff, Send, Trash2, Eye } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { useToast } from "@/components/Toast";
import { useConfirm } from "@/components/ConfirmDialog";
import { COMMENT_MAX_LENGTH, type ForumComment, type ForumRole, type ForumThread } from "@/lib/forumTypes";
import { AuthorLine, CategoryPill, Composer } from "./ForumBits";
import ForumText from "./ForumText";
import CommentCard from "./CommentCard";
import EditPost from "./EditPost";
import LikeButton from "./LikeButton";
import ReportDialog from "./ReportDialog";
import { useForumThread } from "./useForumThread";

export default function ForumThreadView({
  role, postId, cache, returnTo, onBack, onDelete,
}: {
  role: ForumRole;
  postId: number;
  cache: Map<number, ForumThread>;
  returnTo: string;
  onBack: () => void;
  onDelete: () => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const [reply, setReply] = useState("");
  const [quote, setQuote] = useState<ForumComment | null>(null);
  // null : pas d'édition ; sinon le texte avec lequel ouvrir l'éditeur.
  const [editing, setEditing] = useState<{ title: string; content: string } | null>(null);
  const [report, setReport] = useState<{ type: "post" | "comment"; id: number } | null>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const { thread, error, toggleLike, toggleFollow, sendReply, deleteComment, editComment, editPost, setSolution, moderate } =
    useForumThread(postId, cache);

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?t=${postId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Lien copié.");
    } catch {
      toast.error("Impossible de copier le lien.");
    }
  };

  const publish = async () => {
    const content = reply.trim();
    if (!content) return;
    const quoted = quote;
    setReply("");
    setQuote(null);
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })));
    if (!(await sendReply(content, quoted))) {
      setReply((now) => now || content);
      setQuote(quoted);
    }
  };

  const quoteComment = (c: ForumComment) => {
    setQuote(c);
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const askDeletePost = async () => {
    if (!(await confirm("Le sujet et toutes ses réponses seront supprimés.", { title: "Supprimer le sujet ?", confirmLabel: "Supprimer" }))) return;
    onDelete();
  };

  const askDeleteComment = async (id: number) => {
    if (!(await confirm("Cette réponse sera supprimée.", { title: "Supprimer la réponse ?", confirmLabel: "Supprimer" }))) return;
    await deleteComment(id);
  };

  const savePost = async (next: { title: string; content: string }) => {
    setEditing(null);
    if (!(await editPost(next))) setEditing(next);
  };

  if (error) {
    return (
      <div className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] p-10 text-center">
        <p className="text-[var(--text-muted)] mb-5">{error}</p>
        <GlassButton variant="outline" size="sm" onClick={onBack}><ArrowLeft className="w-4 h-4" /> Retour au forum</GlassButton>
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Chargement du sujet">
        <div className="h-9 w-32 bg-white rounded-full" />
        <div className="bg-white rounded-[20px] p-6 space-y-3">
          <div className="h-6 w-2/3 bg-gray-100 rounded" />
          <div className="h-3 w-full bg-gray-100 rounded" />
          <div className="h-3 w-5/6 bg-gray-100 rounded" />
        </div>
      </div>
    );
  }

  const solution = thread.solved_comment_id ? thread.comments.find((c) => c.id === thread.solved_comment_id) : null;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <GlassButton variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" /> Forum
        </GlassButton>
        {thread.canModerate && (
          <div className="flex gap-2">
            <GlassButton variant="ghost" size="sm" onClick={() => moderate({ is_pinned: !thread.is_pinned })}>
              {thread.is_pinned ? <><PinOff className="w-4 h-4" /> Désépingler</> : <><Pin className="w-4 h-4" /> Épingler</>}
            </GlassButton>
            <GlassButton variant="ghost" size="sm" onClick={() => moderate({ is_locked: !thread.is_locked })}>
              {thread.is_locked ? <><LockOpen className="w-4 h-4" /> Déverrouiller</> : <><Lock className="w-4 h-4" /> Verrouiller</>}
            </GlassButton>
          </div>
        )}
      </div>

      {/* ── Sujet ── */}
      <article className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-6 md:p-8">
        <div className="flex items-center gap-1.5 flex-wrap mb-3">
          {thread.category && <CategoryPill name={thread.category.name} color={thread.category.color} />}
          {thread.is_pinned && <Tag icon={Pin} label="Épinglé" cls="bg-[rgba(197,161,72,0.15)] text-[var(--greek-bronze)]" />}
          {thread.solved_comment_id && <Tag icon={CheckMarkIcon} label="Résolu" cls="bg-emerald-50 text-emerald-700" />}
          {thread.is_locked && <Tag icon={Lock} label="Verrouillé" cls="bg-gray-100 text-gray-600" />}
        </div>

        {editing ? (
          <EditPost initial={editing} onCancel={() => setEditing(null)} onSave={savePost} />
        ) : (
          <>
            <h1 className="font-[family-name:var(--font-display)] font-bold text-2xl md:text-3xl text-[var(--greek-blue)] leading-tight mb-5 [overflow-wrap:anywhere]">
              {thread.title}
            </h1>
            <AuthorLine author={thread.author} date={thread.created_at} edited={!!thread.updated_at} viewerRole={role} returnTo={returnTo} size="md" />
            <ForumText text={thread.content} className="mt-5" />
          </>
        )}

        <div className="flex items-center justify-between gap-3 flex-wrap mt-6 pt-4 border-t border-[rgba(197,161,72,0.18)]">
          <div className="flex items-center gap-2 flex-wrap">
            <LikeButton liked={thread.liked} count={thread.like_count} onClick={() => toggleLike()} />
            <GlassButton variant={thread.following ? "navy" : "outline"} size="sm" onClick={toggleFollow}>
              {thread.following ? <><BellOff className="w-4 h-4" /> Ne plus suivre</> : <><Bell className="w-4 h-4" /> Suivre</>}
            </GlassButton>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] tabular-nums px-2">
              <Eye className="w-3.5 h-3.5" /> {thread.view_count} vues
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <GlassIconButton icon={Link2} color="gray" size="sm" onClick={copyLink} aria-label="Copier le lien du sujet" />
            {!thread.canEdit && (
              <GlassIconButton icon={Flag} color="orange" size="sm" onClick={() => setReport({ type: "post", id: thread.id })} aria-label="Signaler ce sujet" />
            )}
            {thread.canEdit && !editing && (
              <GlassIconButton icon={Pencil} color="navy" size="sm" onClick={() => setEditing({ title: thread.title, content: thread.content })} aria-label="Modifier le sujet" />
            )}
            {thread.canEdit && (
              <GlassIconButton icon={Trash2} color="red" size="sm" onClick={askDeletePost} aria-label="Supprimer le sujet" />
            )}
          </div>
        </div>
      </article>

      {/* ── Meilleure réponse, remontée en tête ── */}
      {solution && (
        <div className="rounded-[20px] border-2 border-emerald-300 bg-emerald-50/60 p-5">
          <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 mb-3">
            <CheckMark className="w-4 h-4" /> Meilleure réponse
          </p>
          <AuthorLine author={solution.author} date={solution.created_at} viewerRole={role} returnTo={returnTo} size="sm" />
          <ForumText text={solution.content} className="mt-3" />
          <div className="mt-3">
            <GlassButton href={`#reponse-${solution.id}`} variant="outline" size="sm">Voir dans la discussion</GlassButton>
          </div>
        </div>
      )}

      {/* ── Réponses ── */}
      <section aria-label="Réponses">
        <h2 className="flex items-center gap-2 font-bold text-[var(--greek-blue)] mb-3 px-1">
          <Emblem3D kind="chat" size={28} float={false} />
          {thread.comments.length === 0 ? "Aucune réponse pour l'instant" : `${thread.comments.length} réponse${thread.comments.length > 1 ? "s" : ""}`}
        </h2>
        <ol className="space-y-3">
          {thread.comments.map((c) => (
            <li key={c.id} id={`reponse-${c.id}`} className="scroll-mt-[calc(var(--nav-h)+1rem)]">
              <CommentCard
                comment={c}
                role={role}
                returnTo={returnTo}
                isSolution={thread.solved_comment_id === c.id}
                isOp={!!c.author && c.author.id === thread.author?.id}
                canMarkSolution={thread.canMarkSolution}
                locked={thread.is_locked && !thread.canModerate}
                onLike={() => toggleLike(c.id)}
                onQuote={() => quoteComment(c)}
                onReport={() => setReport({ type: "comment", id: c.id })}
                onDelete={() => askDeleteComment(c.id)}
                onSolution={() => setSolution(thread.solved_comment_id === c.id ? null : c.id)}
                onEdit={(content) => editComment(c.id, content)}
              />
            </li>
          ))}
        </ol>
      </section>

      {/* ── Répondre ── */}
      <div ref={composerRef} className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-5">
        {thread.is_locked && !thread.canModerate ? (
          <p className="text-sm text-[var(--text-muted)] flex items-center gap-2">
            <Lock className="w-4 h-4" /> Ce sujet est verrouillé : on ne peut plus y répondre.
          </p>
        ) : (
          <div className="space-y-3">
            <h2 className="font-bold text-[var(--greek-blue)] flex items-center gap-2"><Emblem3D kind="chat" size={28} float={false} /> Ta réponse</h2>
            {quote && (
              <div className="flex items-start justify-between gap-3 rounded-2xl bg-[var(--greek-cream)] border-l-4 border-[var(--greek-gold)] px-4 py-2">
                <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                  <span className="font-semibold text-[var(--greek-blue)]">{quote.author?.displayName ?? "Utilisateur"} : </span>
                  {quote.content}
                </p>
                <GlassButton onClick={() => setQuote(null)} variant="ghost" size="sm" className="shrink-0">Retirer</GlassButton>
              </div>
            )}
            <Composer label="Ta réponse" value={reply} onChange={setReply} max={COMMENT_MAX_LENGTH} placeholder="Aide, explique, pose une question…" minRows={4} />
            <div className="flex justify-end">
              <GlassButton variant="navy" size="sm" onClick={publish} disabled={!reply.trim()}>
                <Send className="w-4 h-4" /> Publier la réponse
              </GlassButton>
            </div>
          </div>
        )}
      </div>

      {report && <ReportDialog target={report} onClose={() => setReport(null)} />}
    </div>
  );
}

function Tag({ icon: Icon, label, cls }: { icon: typeof Pin; label: string; cls: string }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${cls}`}>
      <Icon className="w-3 h-3" aria-hidden="true" /> {label}
    </span>
  );
}
