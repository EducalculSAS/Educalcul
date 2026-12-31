"use client";

import { useState, useRef } from "react";
import Emblem3D from "@/components/Emblem3D";
import { supabase } from "@/lib/supabaseClient";
import { getMyProfile } from "@/lib/updateMyProfile";
import { Send, ChevronDown, ChevronUp, Plus } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassCloseButton from "@/components/ui/GlassCloseButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { formatParisDayMonth } from "@/lib/parisDate";

interface Reply {
  id: number;
  reply_message: string;
  is_admin: boolean;
  author_name: string | null;
  replied_at: string;
}

interface Ticket {
  id: number;
  subject: string;
  message: string;
  status: string;
  created_at: string;
  updated_at: string;
  replies: Reply[];
}

/** Lien destiné à l'équipe (demande de niveau) : le parent n'a pas à le relire. */
const ADMIN_LINK_LINE = /\n?Fiche élève : \/admin\/\S+/;

const inputCls = "w-full px-4 py-2.5 border border-[rgba(197,161,72,0.25)] rounded-xl focus:ring-2 focus:ring-[var(--greek-blue)] focus:border-transparent outline-none text-sm bg-white";
const labelCls = "block text-xs font-semibold text-gray-600 mb-1.5";

/** Liste des tickets + formulaire de création + réponse : mutations pures,
 * isolées en client island. Les tickets initiaux arrivent déjà chargés du
 * serveur. */
export default function SupportTickets({ initialTickets }: { initialTickets: Ticket[] }) {
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [openTicketIds, setOpenTicketIds] = useState<Set<number>>(new Set());
  const [replyText, setReplyText] = useState<Record<number, string>>({});
  const bottomRef = useRef<HTMLDivElement>(null);

  const [showForm, setShowForm] = useState(false);
  const [newForm, setNewForm] = useState({ subject: "", message: "" });
  const [toast, setToast] = useState<string | null>(null);

  const showError = (text: string) => {
    setToast(`Erreur : ${text || "Envoi impossible"}`);
    setTimeout(() => setToast(null), 4000);
  };

  const submitNewTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    // Affiché tout de suite (identifiant provisoire négatif) ; retiré et rendu au formulaire si le serveur refuse.
    const form = newForm;
    const now = new Date().toISOString();
    const tempId = -Date.now();
    setTickets((list) => [{ id: tempId, ...form, status: "Ouvert", created_at: now, updated_at: now, replies: [] }, ...list]);
    setShowForm(false);
    setNewForm({ subject: "", message: "" });
    setToast("Ticket envoyé. Un admin vous répondra bientôt.");
    setTimeout(() => setToast(null), 4000);
    const fail = (text: string) => {
      setTickets((list) => list.filter((t) => t.id !== tempId));
      setNewForm(form);
      setShowForm(true);
      showError(text);
    };
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!session || !user) return fail("Session expirée");
      const profile = await getMyProfile<{ first_name?: string; last_name?: string; email?: string }>();
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          userEmail: profile?.email || user.email,
          userName: `${profile?.first_name || ""} ${profile?.last_name || ""}`.trim(),
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) return fail(data.error);
      setTickets((list) => list.map((t) => (t.id === tempId ? { ...data, replies: [] } : t)));
    } catch {
      fail("Erreur réseau");
    }
  };

  const toggleTicket = (id: number) => {
    setOpenTicketIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleReply = async (ticketId: number) => {
    const msg = replyText[ticketId]?.trim();
    const ticket = tickets.find((t) => t.id === ticketId);
    if (!msg || !ticket || ticketId < 0) return;
    const now = new Date().toISOString();
    const temp: Reply = { id: -Date.now(), reply_message: msg, is_admin: false, author_name: null, replied_at: now };
    const patchTicket = (fn: (t: Ticket) => Ticket) => setTickets((list) => list.map((t) => (t.id === ticketId ? fn(t) : t)));
    patchTicket((t) => ({ ...t, status: "En attente", updated_at: now, replies: [...(t.replies || []), temp] }));
    setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
    const fail = (text: string) => {
      patchTicket((t) => ({ ...t, status: ticket.status, updated_at: ticket.updated_at, replies: t.replies.filter((r) => r.id !== temp.id) }));
      setReplyText((prev) => ({ ...prev, [ticketId]: msg }));
      showError(text);
    };
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return fail("Session expirée");
      const res = await fetch("/api/parent/support/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ ticketId, message: msg }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return fail(data.error);
      patchTicket((t) => ({ ...t, replies: t.replies.map((r) => (r.id === temp.id ? data.reply : r)) }));
    } catch {
      fail("Erreur réseau");
    }
  };

  const statusColor = (s: string) => {
    if (s === "Résolu") return "bg-green-100 text-green-700";
    if (s === "En attente") return "bg-amber-100 text-amber-700";
    return "bg-blue-100 text-blue-700";
  };

  return (
    <>
      {toast && (
        <div className={`fixed bottom-6 right-6 z-[60] px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold text-white ${toast.startsWith("Erreur") ? "bg-red-600" : "bg-green-600"}`}>
          {toast}
        </div>
      )}

      {!showForm ? (
        <div className="flex justify-end">
          <GlassButton onClick={() => setShowForm(true)} variant="navy">
            <Plus size={18} aria-hidden="true" /> Écrire à l&apos;équipe
          </GlassButton>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-[var(--greek-blue)] font-[family-name:var(--font-display)]">Nouveau message</h2>
            <GlassCloseButton onClick={() => setShowForm(false)} variant="light" size="sm" />
          </div>
          <form onSubmit={submitNewTicket} className="space-y-4">
            <div>
              <label className={labelCls}>Sujet *</label>
              <input value={newForm.subject} onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })} className={inputCls} placeholder="Ex : Je n'arrive pas à accéder à mon abonnement" required minLength={5} maxLength={500} />
            </div>
            <div>
              <label className={labelCls}>Message *</label>
              <textarea value={newForm.message} onChange={(e) => setNewForm({ ...newForm, message: e.target.value })} className={inputCls + " h-32 resize-none"} placeholder="Décrivez votre problème en détail..." required minLength={20} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <GlassButton onClick={() => setShowForm(false)} variant="ghost" size="sm">Annuler</GlassButton>
              <GlassButton type="submit" variant="navy" size="sm">
                <Send size={14} /> Envoyer
              </GlassButton>
            </div>
          </form>
        </div>
      )}

      {tickets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] p-12 text-center shadow-sm">
          <div className="mb-4"><Emblem3D kind="mail" size={88} /></div>
          <p className="text-gray-600 font-medium">Aucun message pour le moment</p>
          <p className="text-gray-500 text-sm mt-1">Écrivez-nous avec le bouton ci-dessus : les réponses arrivent ici.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {tickets.map((ticket) => {
            const isOpen = openTicketIds.has(ticket.id);
            const allReplies = (ticket.replies || []).sort((a, b) => new Date(a.replied_at).getTime() - new Date(b.replied_at).getTime());
            return (
              <div key={ticket.id} className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm overflow-hidden">
                <button onClick={() => toggleTicket(ticket.id)} className="w-full px-6 py-4 flex items-start justify-between hover:bg-gray-50 transition-colors text-left">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="font-bold text-[var(--greek-blue)] truncate">{ticket.subject}</p>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${statusColor(ticket.status)}`}>{ticket.status}</span>
                    </div>
                    <p className="text-xs text-gray-400">
                      {allReplies.length > 0
                        ? `${allReplies.length} message${allReplies.length > 1 ? "s" : ""} · ${new Date(ticket.updated_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}`
                        : `Ouvert le ${new Date(ticket.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}`}
                    </p>
                  </div>
                  {isOpen ? <ChevronUp className="w-5 h-5 text-gray-400 shrink-0 ml-3" /> : <ChevronDown className="w-5 h-5 text-gray-400 shrink-0 ml-3" />}
                </button>

                {isOpen && (
                  <div className="border-t border-gray-100">
                    <div className="px-6 py-4 space-y-4 max-h-96 overflow-y-auto">
                      {(() => {
                        // Le 1er message est celui de l'utilisateur — SAUF si le
                        // ticket a été ouvert par l'équipe (préfixe dédié).
                        const fromTeam = ticket.message.startsWith("[Message de l'équipe Educalcul]");
                        return (
                          <div className={`flex ${fromTeam ? "justify-start" : "justify-end"}`}>
                            <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${fromTeam ? "bg-[var(--greek-cream)] border border-[rgba(197,161,72,0.25)] rounded-tl-sm" : "bg-[var(--greek-blue)] text-white rounded-tr-sm"}`}>
                              <p className={`text-xs font-semibold mb-1 ${fromTeam ? "text-[var(--greek-gold)]" : "text-white/70"}`}>{fromTeam ? "Équipe Educalcul" : "Vous"}</p>
                              <p className={`text-sm leading-relaxed whitespace-pre-wrap ${fromTeam ? "text-gray-700" : "text-white"}`}>
                                {ticket.message.replace("[Message de l'équipe Educalcul]\n\n", "").replace(ADMIN_LINK_LINE, "")}
                              </p>
                              <p className={`text-xs mt-1.5 ${fromTeam ? "text-gray-400" : "text-white/50 text-right"}`}>
                                {formatParisDayMonth(ticket.created_at, { time: true, pad: false })}
                              </p>
                            </div>
                          </div>
                        );
                      })()}

                      {allReplies.map((reply) => (
                        <div key={reply.id} className={`flex ${reply.is_admin ? "justify-start" : "justify-end"}`}>
                          <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${reply.is_admin ? "bg-[var(--greek-cream)] border border-[rgba(197,161,72,0.25)] rounded-tl-sm" : "bg-[var(--greek-blue)] text-white rounded-tr-sm"}`}>
                            {reply.is_admin && <p className="text-xs font-semibold text-[var(--greek-gold)] mb-1">{reply.author_name || "Équipe Educalcul"}</p>}
                            <p className={`text-sm leading-relaxed whitespace-pre-wrap ${reply.is_admin ? "text-gray-700" : "text-white"}`}>{reply.reply_message}</p>
                            <p className={`text-xs mt-1.5 ${reply.is_admin ? "text-gray-400" : "text-white/50 text-right"}`}>
                              {formatParisDayMonth(reply.replied_at, { time: true, pad: false })}
                            </p>
                          </div>
                        </div>
                      ))}
                      <div ref={bottomRef} />
                    </div>

                    {ticket.status !== "Résolu" ? (
                      <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
                        <div className="flex gap-3 items-end">
                          <textarea
                            value={replyText[ticket.id] || ""}
                            onChange={(e) => setReplyText((prev) => ({ ...prev, [ticket.id]: e.target.value }))}
                            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleReply(ticket.id); } }}
                            placeholder="Votre réponse..."
                            rows={2}
                            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:border-[var(--greek-blue)] bg-white"
                          />
                          <GlassIconButton
                            icon={Send}
                            onClick={() => handleReply(ticket.id)}
                            disabled={ticket.id < 0 || !replyText[ticket.id]?.trim()}
                            color="navy"
                            aria-label="Envoyer la réponse"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="px-6 py-3 bg-green-50 border-t border-green-100 text-center text-sm text-green-600 font-medium">
                        Ticket résolu
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
