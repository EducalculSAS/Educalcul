import { AlertCircle, Archive, ArrowLeft, Clock, RefreshCcw, Send, Tag, Trash2, User } from "lucide-react";
import CheckMark from "@/components/ui/CheckMark";
import Emblem3D from "@/components/Emblem3D";
import LoaderDots from "@/components/LoaderDots";
import GlassButton from "@/components/ui/GlassButton";
import { PriorityBadge, StatusBadge } from "./TicketBadges";
import type { Ticket, TicketReply } from "./types";

export default function TicketDetail({
  ticket, replies, replyMessage, replyLoading, onReplyChange, onReply, onBack, onResolve, onArchive, onDelete,
}: {
  ticket: Ticket;
  /** null : pas encore arrivées. */
  replies: TicketReply[] | null;
  replyMessage: string;
  replyLoading: boolean;
  onReplyChange: (value: string) => void;
  onReply: () => void;
  onBack: () => void;
  onResolve: () => void;
  onArchive: (archive: boolean) => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-4 border-b border-[rgba(197,161,72,0.25)] flex items-center justify-between bg-gray-50">
        <GlassButton size="sm" variant="ghost" onClick={onBack}>
          <ArrowLeft size={18} /> Retour à la liste
        </GlassButton>
        <div className="flex items-center gap-2">
          {ticket.is_archived ? (
            <>
              <GlassButton size="sm" variant="outline" onClick={() => onArchive(false)}>
                <RefreshCcw size={14} /> Restaurer
              </GlassButton>
              <GlassButton size="sm" variant="danger" onClick={onDelete}>
                <Trash2 size={14} /> Supprimer
              </GlassButton>
            </>
          ) : (
            <>
              <GlassButton
                size="sm"
                variant="outline"
                disabled={ticket.status === "Résolu"}
                onClick={() => onResolve()}
              >
                <CheckMark size={14} /> Marquer Résolu
              </GlassButton>
              <GlassButton size="sm" variant="ghost" onClick={() => onArchive(true)}>
                <Archive size={14} /> Archiver
              </GlassButton>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        {/* Ticket Info */}
        <div className="bg-white p-6 rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-2xl font-bold text-gray-800">
              {ticket.subject}
            </h2>
            <div className="flex items-center gap-2">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600 mb-6 bg-gray-50 p-4 rounded-xl">
            <div className="flex items-center gap-2">
              <User size={16} />
              <span className="font-semibold">Utilisateur:</span>{" "}
              {ticket.user_name || "Inconnu"} ({ticket.user_email})
              {!ticket.user_id && <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">Contact public</span>}
            </div>
            <div className="flex items-center gap-2">
              <Clock size={16} />
              <span className="font-semibold">Créé le:</span>{" "}
              {new Date(ticket.created_at).toLocaleString(
                "fr-FR"
              , { timeZone: "Europe/Paris" })}
            </div>
            <div className="flex items-center gap-2">
              <Tag size={16} />
              <span className="font-semibold">ID:</span> #
              {ticket.id}
            </div>
            <div className="flex items-center gap-2">
              <User size={16} />
              <span className="font-semibold">Assigné à:</span>{" "}
              {ticket.assigned_to || "Non assigné"}
            </div>
          </div>

          <div className="prose max-w-none text-gray-800 p-4 bg-blue-50/50 rounded-xl border border-blue-100">
            <p className="whitespace-pre-wrap">
              {ticket.message}
            </p>
          </div>
        </div>

        {/* Replies */}
        <div className="space-y-6">
          <h3 className="text-lg font-semibold text-[var(--greek-blue)] flex items-center gap-2">
            <Emblem3D kind="chat" size={28} float={false} />
            Historique de la conversation
          </h3>

          {!replies ? (
              <div className="flex justify-center py-4"><LoaderDots /></div>
            ) : replies.length === 0 ? (
            <p className="text-gray-500 italic text-center py-4">
              Aucune réponse pour le moment.
            </p>
          ) : (
            replies.map((reply) => (
              <div
                key={reply.id}
                className="bg-gray-50 p-4 rounded-[20px] border border-[rgba(197,161,72,0.25)] ml-8 relative"
              >
                <div className="absolute top-4 -left-3 w-6 h-6 bg-[var(--greek-gold)] rounded-full border-4 border-white flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-[var(--greek-blue)]">
                    {reply.admin_name}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(reply.replied_at).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}
                  </span>
                </div>
                <div className="text-gray-700 whitespace-pre-wrap">
                  {reply.reply_message}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Reply Form */}
        {!ticket.is_archived && (
          <div className="mt-8 bg-white p-6 rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Répondre
            </h3>
            <form onSubmit={(e) => { e.preventDefault(); onReply(); }}>
              <textarea
                value={replyMessage}
                onChange={(e) => onReplyChange(e.target.value)}
                aria-label="Réponse au ticket"
                className="w-full p-4 border border-[rgba(197,161,72,0.25)] rounded-xl focus:ring-2 focus:ring-[var(--greek-blue)] focus:border-transparent min-h-[150px]"
                placeholder="Écrivez votre réponse ici..."
                required
              ></textarea>
              <div className="mt-4 flex justify-between items-center">
                <div className="text-sm text-gray-500">
                  <span className="font-semibold text-yellow-600">
                    <AlertCircle size={14} className="inline mr-1" />
                    Note:
                  </span>
                  Une réponse marquera automatiquement le ticket comme
                  &quot;Répondu&quot;.
                </div>
                <GlassButton
                  size="sm"
                  variant="navy"
                  disabled={replyLoading || !replyMessage.trim()}
                  onClick={onReply}
                >
                  {replyLoading ? (
                    <LoaderDots />
                  ) : (
                    <Send size={18} />
                  )}
                  Envoyer la réponse
                </GlassButton>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
