"use client";

import { CheckMarkIcon } from "@/components/ui/CheckMark";
import { useToast } from "@/components/Toast";
import Emblem3D from "@/components/Emblem3D";
import type { LucideIcon } from "lucide-react";
import LoaderDots from "@/components/LoaderDots";
import PageHero from "@/components/PageHero";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { getMyProfile } from "@/lib/updateMyProfile";
import { Plus, Clock, AlertCircle, Send, ChevronDown, ChevronUp } from "lucide-react";
import { useAITutor } from "@/contexts/AITutorContext";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassCloseButton from "@/components/ui/GlassCloseButton";

/** Réponse à un ticket (de l'équipe ou de l'utilisateur). */
interface SupportReply { id: number | string; is_admin?: boolean; admin_name?: string; color?: string; label?: string; replied_at?: string | null; reply_message?: string }
/** Ticket renvoyé par /api/support. */
interface SupportTicket { id: number; subject: string; message: string; priority?: string; status: string; created_at: string; replies?: SupportReply[] }

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: LucideIcon }> = {
  "Ouvert":    { label: "Ouvert",    color: "bg-blue-100 text-blue-700",    icon: Clock },
  "En cours":  { label: "En cours",  color: "bg-orange-100 text-orange-700", icon: AlertCircle },
  "Répondu":   { label: "Répondu",   color: "bg-purple-100 text-purple-700", icon: CheckMarkIcon },
  "Résolu":    { label: "Résolu",    color: "bg-green-100 text-green-700",   icon: CheckMarkIcon },
  "En attente": { label: "En attente", color: "bg-amber-100 text-amber-700", icon: Clock },
  // legacy
  open:        { label: "Ouvert",    color: "bg-blue-100 text-blue-700",    icon: Clock },
  in_progress: { label: "En cours",  color: "bg-orange-100 text-orange-700", icon: AlertCircle },
  resolved:    { label: "Résolu",    color: "bg-green-100 text-green-700",   icon: CheckMarkIcon },
};

const inputCls = "w-full px-4 py-2.5 border border-[rgba(197,161,72,0.25)] rounded-xl focus:ring-2 focus:ring-[var(--greek-blue)] focus:border-transparent outline-none text-sm bg-white";
const labelCls = "block text-xs font-semibold text-gray-600 mb-1.5";

// ─────────────────────────────────────────────────────────────────────────────

/** Support de l'élève (le parent a sa propre page, components/parent/SupportTickets). */
export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const toast = useToast();
  const [form, setForm] = useState({ subject: "", message: "" });
  const [userInfo, setUserInfo] = useState<{ authId: string; email?: string; first_name?: string; last_name?: string } | null>(null);
  const [replyText, setReplyText] = useState<Record<number, string>>({});
  const [sending, setSending] = useState<number | null>(null);
  const { setPageContext, clearContext } = useAITutor();

  // Bascule le widget Calia global (bas droite) en "mode support" — plus de
  // tuteur maths, mêmes limites/textes que le bot support parent — uniquement
  // pendant qu'on est sur cette page.
  useEffect(() => {
    setPageContext({ page: "support" });
    return () => clearContext();
  }, [setPageContext, clearContext]);

  useEffect(() => {
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("session");
        const u = await getMyProfile<{ first_name?: string; last_name?: string; email?: string }>();
        setUserInfo({ ...u, authId: user.id, email: u?.email || user.email });
        const res = await fetch(`/api/support?userId=${user.id}`);
        if (!res.ok) throw new Error(`support-${res.status}`);
        setTickets(await res.json());
      } catch {
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInfo) return toast.error("Impossible d'envoyer pour le moment : recharge la page.");
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userInfo.authId,
          userEmail: userInfo.email,
          userName: `${userInfo.first_name || ""} ${userInfo.last_name || ""}`.trim(),
          subject: form.subject,
          message: form.message,
        }),
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.error || "Envoi impossible.");
      toast.success("Message envoyé. L'équipe te répondra bientôt.");
      setShowForm(false);
      setForm({ subject: "", message: "" });
      setTickets((list) => [{ ...data, replies: [] }, ...list]);
    } catch {
      toast.error("Envoi impossible : vérifie ta connexion puis réessaie.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (ticketId: number) => {
    const msg = replyText[ticketId]?.trim();
    if (!msg || !userInfo || sending !== null) return;
    setSending(ticketId);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return toast.error("Ta connexion a expiré : recharge la page.");
      const res = await fetch("/api/parent/support/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ ticketId, message: msg }),
      });
      const data = await res.json();
      if (!res.ok) return toast.error(data.error || "Envoi impossible.");
      setReplyText(prev => ({ ...prev, [ticketId]: "" }));
      setTickets((list) => list.map((t) => t.id === ticketId
        ? { ...t, status: "En attente", replies: [...(t.replies || []), data.reply] }
        : t));
    } catch {
      toast.error("Envoi impossible : vérifie ta connexion puis réessaie.");
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--greek-cream)] pb-12">
      {/* Hero */}
      <PageHero
        back={{ href: "/child/dashboard", label: "Tableau de bord" }}
        emblem="mail"
        title="Support"
        badge="Aide"
        subtitle="Écris à l'équipe, on te répond rapidement."
        width="4xl"
      />

      <div className="container mx-auto max-w-3xl px-4 space-y-6">

        {/* Nouveau ticket */}
        {!showForm ? (
          <GlassButton onClick={() => setShowForm(true)} variant="navy" fullWidth className="font-bold">
            <Plus size={18} /> Écrire à l&apos;équipe
          </GlassButton>
        ) : (
          <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-[var(--greek-blue)] font-[family-name:var(--font-display)]">Nouveau message</h2>
              <GlassCloseButton onClick={() => setShowForm(false)} variant="light" size="sm" />
            </div>
            <form onSubmit={submitTicket} className="space-y-4">
              <div>
                <label className={labelCls}>Sujet *</label>
                <input value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} className={inputCls} placeholder="Ex : Je n'arrive pas à accéder à mes exercices" required minLength={5} maxLength={500} />
              </div>
              <div>
                <label className={labelCls}>Message *</label>
                <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} className={inputCls + " h-32 resize-none"} placeholder="Explique ton problème en détail (20 caractères au moins)" required minLength={20} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <GlassButton onClick={() => setShowForm(false)} variant="ghost" size="sm">Annuler</GlassButton>
                <GlassButton
                  type="submit"
                  variant="navy"
                  size="sm"
                  disabled={submitting}
                >
                  {submitting ? "Envoi..." : <><Send size={14} /> Envoyer</>}
                </GlassButton>
              </div>
            </form>
          </div>
        )}

        {/* Liste des tickets */}
        <div>
          <div className="flex items-center gap-3 mb-4">
            <Emblem3D kind="mail" size={28} float={false} />
            <h2 className="text-xl font-bold text-[var(--greek-blue)]">Mes messages ({tickets.length})</h2>
          </div>
          {loading ? (
            <div className="flex justify-center py-12 text-[var(--greek-blue)]"><LoaderDots size="md" /></div>
          ) : loadFailed ? (
            <p className="text-sm text-red-600 text-center py-8">Impossible de charger tes messages : recharge la page.</p>
          ) : tickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] p-10 text-center text-gray-400">
              <Emblem3D kind="chat" size={72} className="mx-auto mb-3" />
              <p>Aucun message pour le moment.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map(ticket => {
                const st = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.open;
                const StatusIcon = st.icon;
                const isExpanded = expanded.has(ticket.id);
                const replies = ticket.replies || [];
                return (
                  <div key={ticket.id} className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm overflow-hidden">
                    <button onClick={() => setExpanded(prev => { const next = new Set(prev); if (isExpanded) next.delete(ticket.id); else next.add(ticket.id); return next; })}
                      className="w-full p-5 flex items-start justify-between gap-4 text-left hover:bg-gray-50 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${st.color}`}>
                            <StatusIcon size={11} />{st.label}
                          </span>
                          {ticket.priority === "high" && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Prioritaire</span>}
                          {replies.length > 0 && <span className="text-xs font-bold text-[var(--greek-blue)] bg-blue-50 px-2 py-0.5 rounded-full">{replies.length} réponse{replies.length > 1 ? "s" : ""}</span>}
                        </div>
                        <p className="font-bold text-gray-800 truncate">{ticket.subject}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{new Date(ticket.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "short", year: "numeric" })}</p>
                      </div>
                      {isExpanded ? <ChevronUp size={16} className="text-gray-400 shrink-0 mt-1" /> : <ChevronDown size={16} className="text-gray-400 shrink-0 mt-1" />}
                    </button>

                    {isExpanded && (
                      <div className="border-t border-[rgba(197,161,72,0.25)] p-5 space-y-4">
                        {/* Message original */}
                        <div className="bg-gray-50 rounded-xl p-4">
                          <p className="text-xs font-semibold text-gray-400 mb-2">Ton message</p>
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">{ticket.message}</p>
                        </div>
                        {/* Réponses */}
                        {replies.length > 0 && (
                          <div className="space-y-3">
                            {replies.map((r) => (
                              <div key={r.id} className={`flex ${r.is_admin ? "justify-start" : "justify-end"}`}>
                                <div className={`max-w-[85%] rounded-xl p-4 ${r.is_admin ? "bg-[var(--greek-blue)]/5 border border-[var(--greek-blue)]/10" : "bg-[var(--greek-blue)] text-white"}`}>
                                  <div className="flex items-center justify-between gap-3 mb-2">
                                    <span className={`text-xs font-bold ${r.is_admin ? "text-[var(--greek-blue)]" : "text-white/80"}`}>{r.is_admin ? (r.admin_name || "Support Educalcul") : "Toi"}</span>
                                    <span className={`text-xs ${r.is_admin ? "text-gray-400" : "text-white/60"}`}>{(r.replied_at ? new Date(r.replied_at) : new Date()).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                                  </div>
                                  <p className={`text-sm whitespace-pre-wrap ${r.is_admin ? "text-gray-700" : "text-white"}`}>{r.reply_message}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {replies.length === 0 && (ticket.status === "open" || ticket.status === "Ouvert") && (
                          <p className="text-xs text-gray-400 italic text-center py-2">En attente de réponse de notre équipe...</p>
                        )}

                        {/* Répondre */}
                        {ticket.status !== "Résolu" && ticket.status !== "resolved" && (
                          <div className="flex gap-2 items-end pt-2 border-t border-gray-100">
                            <textarea
                              value={replyText[ticket.id] || ""}
                              onChange={e => setReplyText(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleReply(ticket.id); } }}
                              placeholder="Ta réponse..."
                              rows={2}
                              className="flex-1 px-4 py-3 border border-gray-300 rounded-xl text-sm resize-none focus:outline-none focus:border-[var(--greek-blue)] bg-white"
                            />
                            <GlassIconButton
                              icon={Send}
                              onClick={() => handleReply(ticket.id)}
                              disabled={!replyText[ticket.id]?.trim()}
                              loading={sending === ticket.id}
                              color="navy"
                              aria-label="Envoyer la réponse"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
