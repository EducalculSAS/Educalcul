"use client";

import { useState } from "react";
import { Flag, Pencil, Quote, Trash2 } from "lucide-react";
import CheckMark from "@/components/ui/CheckMark";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { COMMENT_MAX_LENGTH, type ForumComment, type ForumRole } from "@/lib/forumTypes";
import { AuthorLine, Composer } from "./ForumBits";
import ForumText from "./ForumText";
import LikeButton from "./LikeButton";

export default function CommentCard({
  comment, role, returnTo, isSolution, isOp, canMarkSolution, locked,
  onLike, onQuote, onReport, onDelete, onSolution, onEdit,
}: {
  comment: ForumComment; role: ForumRole; returnTo: string; isSolution: boolean; isOp: boolean;
  canMarkSolution: boolean; locked: boolean;
  onLike: () => void; onQuote: () => void; onReport: () => void; onDelete: () => void; onSolution: () => void;
  onEdit: (content: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);

  const save = async () => {
    if (!draft.trim()) return;
    setEditing(false);
    // Refusé : l'éditeur se rouvre avec le texte saisi.
    if (!(await onEdit(draft.trim()))) setEditing(true);
  };

  return (
    <div className={`bg-white rounded-[20px] border shadow-sm p-5 ${isSolution ? "border-emerald-300 ring-1 ring-emerald-200" : "border-[rgba(197,161,72,0.25)]"}`}>
      <div className="flex items-start justify-between gap-3">
        <AuthorLine
          author={comment.author}
          date={comment.created_at}
          edited={!!comment.updated_at}
          viewerRole={role}
          returnTo={returnTo}
          size="sm"
          extra={isOp ? <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--greek-cream)] text-[var(--greek-bronze)] border border-[rgba(197,161,72,0.3)]">Auteur du sujet</span> : undefined}
        />
        {isSolution && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 shrink-0">
            <CheckMark className="w-3 h-3" /> Solution
          </span>
        )}
      </div>

      {comment.quoted && (
        <a href={`#reponse-${comment.quoted.id}`} className="block mt-3 rounded-2xl bg-[var(--greek-cream)] border-l-4 border-[var(--greek-gold)] px-4 py-2 no-underline hover:bg-[var(--greek-cream-dark)] transition-colors">
          <p className="text-xs text-[var(--text-muted)] line-clamp-2">
            <Quote className="w-3 h-3 inline -mt-0.5 mr-1 text-[var(--greek-gold)]" />
            <span className="font-semibold text-[var(--greek-blue)]">{comment.quoted.authorName} : </span>
            {comment.quoted.excerpt}
          </p>
        </a>
      )}

      {editing ? (
        <div className="mt-3 space-y-2">
          <Composer label="Modifier la réponse" value={draft} onChange={setDraft} max={COMMENT_MAX_LENGTH} placeholder="" minRows={3} autoFocus />
          <div className="flex justify-end gap-2">
            <GlassButton variant="ghost" size="sm" onClick={() => { setDraft(comment.content); setEditing(false); }}>Annuler</GlassButton>
            <GlassButton variant="navy" size="sm" onClick={save} disabled={!draft.trim()}>Enregistrer</GlassButton>
          </div>
        </div>
      ) : (
        <ForumText text={comment.content} className="mt-3" />
      )}

      {/* Réponse pas encore confirmée par le serveur (identifiant provisoire) : aucune action dessus. */}
      {comment.id > 0 && <div className="flex items-center justify-between gap-2 flex-wrap mt-4">
        <div className="flex items-center gap-2 flex-wrap">
          <LikeButton small liked={comment.liked} count={comment.like_count} onClick={onLike} />
          {!locked && (
            <GlassButton variant="ghost" size="sm" onClick={onQuote}><Quote className="w-3.5 h-3.5" /> Citer</GlassButton>
          )}
          {canMarkSolution && (
            <GlassButton variant={isSolution ? "outline" : "ghost"} size="sm" onClick={onSolution}>
              <CheckMark className="w-3.5 h-3.5" /> {isSolution ? "Retirer la solution" : "Marquer comme solution"}
            </GlassButton>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {!comment.canEdit && <GlassIconButton icon={Flag} color="orange" size="sm" onClick={onReport} aria-label="Signaler cette réponse" />}
          {comment.canEdit && !editing && !locked && <GlassIconButton icon={Pencil} color="navy" size="sm" onClick={() => setEditing(true)} aria-label="Modifier la réponse" />}
          {comment.canEdit && <GlassIconButton icon={Trash2} color="red" size="sm" onClick={onDelete} aria-label="Supprimer la réponse" />}
        </div>
      </div>}
    </div>
  );
}
