"use client";

import CheckMark from "@/components/ui/CheckMark";
import { useEffect, useRef, useState } from "react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { Inbox, Archive, AlertCircle, Trash2, Mail } from "lucide-react";
import { useConfirm } from "@/components/ConfirmDialog";
import PageLoader from "@/components/PageLoader";
import GlassButton from "@/components/ui/GlassButton";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { errMessage } from "@/lib/safeError";
import { sortActiveTickets } from "@/components/admin/sortSupportTickets";
import TicketDetail from "./support/TicketDetail";
import TicketList from "./support/TicketList";
import type { Ticket, TicketReply } from "./support/types";

type ViewMode = "active" | "archived";

/** Tickets support : les actifs arrivent chargés du serveur, les archives sont lues d'avance ;
 * statut, archivage et suppression s'affichent tout de suite (la réponse, un e-mail, attend le serveur). */
export default function AdminSupportClient({ initialTickets }: { initialTickets: Ticket[] }) {
  const confirm = useConfirm();
  const [lists, setLists] = useState<Record<ViewMode, Ticket[] | null>>({ active: initialTickets, archived: null });
  const [viewMode, setViewMode] = useState<ViewMode>("active");
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [replies, setReplies] = useState<Record<number, TicketReply[]>>({});
  const [replyMessage, setReplyMessage] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);
  const [purging, setPurging] = useState(false);
  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const openId = useRef<number | null>(null);
  const tickets = lists[viewMode];
  // Demandes prioritaires encore ouvertes en premier ; les archives gardent l'ordre du serveur.
  const listed = tickets && viewMode === "active" ? sortActiveTickets(tickets) : tickets;

  function showNotification(type: "success" | "error", message: string) {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  }

  async function fetchTickets(view: ViewMode) {
    try {
      const res = await fetch(`/api/admin/support/tickets?view_mode=${view}`);
      if (!res.ok) throw new Error("Erreur lors du chargement des tickets");
      const data = await res.json();
      setLists((l) => ({ ...l, [view]: data }));
    } catch (error: unknown) {
      console.error(error);
      setLists((l) => ({ ...l, [view]: l[view] ?? [] }));
      showNotification("error", errMessage(error));
    }
  }

  useEffect(() => {
    void fetchTickets("archived");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeView = (view: ViewMode) => {
    setViewMode(view);
    void fetchTickets(view);
  };

  const fetchDetails = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/support/tickets/${id}`);
      if (!res.ok) throw new Error("Erreur lors du chargement du ticket");
      const data = await res.json();
      setReplies((r) => ({ ...r, [id]: data.replies }));
      if (openId.current === id) setSelected(data.ticket);
    } catch (error: unknown) {
      console.error(error);
      showNotification("error", errMessage(error));
    }
  };

  const open = (ticket: Ticket) => {
    openId.current = ticket.id;
    setSelected(ticket);
    void fetchDetails(ticket.id);
  };

  const back = () => {
    openId.current = null;
    setSelected(null);
    void fetchTickets(viewMode);
  };

  const patchTicket = (id: number, body: Record<string, string>) =>
    fetch(`/api/admin/support/tickets/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  /** Affiche le changement tout de suite ; listes et ticket reviennent en l'état si le serveur refuse. */
  const optimistic = async (change: (list: Ticket[]) => Ticket[], next: Ticket | null, request: () => Promise<void>, success: string) => {
    const previous = { lists, selected };
    setLists((l) => ({ active: l.active && change(l.active), archived: l.archived && change(l.archived) }));
    openId.current = next?.id ?? null;
    setSelected(next);
    try {
      await request();
      showNotification("success", success);
    } catch (error: unknown) {
      setLists(previous.lists);
      openId.current = previous.selected?.id ?? null;
      setSelected(previous.selected);
      showNotification("error", errMessage(error));
    }
    void fetchTickets("active");
    void fetchTickets("archived");
  };

  const ensure = async (res: Promise<Response>, message: string) => {
    if (!(await res).ok) throw new Error(message);
  };

  const resolve = () => {
    if (!selected) return;
    const { id } = selected;
    void optimistic(
      (list) => list.map((t) => (t.id === id ? { ...t, status: "Résolu" } : t)),
      { ...selected, status: "Résolu" },
      () => ensure(patchTicket(id, { action: "change_status", status: "Résolu" }), "Erreur lors du changement de statut"),
      "Statut mis à jour : Résolu",
    );
  };

  const archive = (archived: boolean) => {
    if (!selected) return;
    const { id } = selected;
    // Le ticket quitte la vue d'où il vient (actifs ou archives).
    void optimistic(
      (list) => list.filter((t) => t.id !== id),
      archived ? null : { ...selected, is_archived: false },
      () => ensure(patchTicket(id, { action: archived ? "archive" : "restore" }), `Erreur lors de ${archived ? "l'archivage" : "la restauration"}`),
      `Ticket ${archived ? "archivé" : "restauré"}`,
    );
  };

  const remove = async () => {
    if (!selected || !(await confirm("Êtes-vous sûr de vouloir supprimer définitivement ce ticket et ses réponses ?"))) return;
    const { id } = selected;
    void optimistic(
      (list) => list.filter((t) => t.id !== id),
      null,
      () => ensure(fetch(`/api/admin/support/tickets/${id}`, { method: "DELETE" }), "Erreur lors de la suppression"),
      "Ticket supprimé définitivement",
    );
  };

  const handlePurge = async () => {
    if (!(await confirm("Voulez-vous vraiment supprimer définitivement tous les tickets archivés ?"))) return;
    setPurging(true);
    try {
      const res = await fetch("/api/admin/support/purge", { method: "DELETE" });
      if (!res.ok) throw new Error("Erreur lors de la suppression des archives");
      const data = await res.json();
      showNotification("success", `Archives supprimées : ${data.deletedCount} ticket${data.deletedCount > 1 ? "s" : ""}.`);
      void fetchTickets("archived");
    } catch (error: unknown) {
      showNotification("error", errMessage(error));
    } finally {
      setPurging(false);
    }
  };

  const reply = async () => {
    if (!selected || !replyMessage.trim()) return;
    setReplyLoading(true);
    try {
      const res = await fetch(`/api/admin/support/tickets/${selected.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: replyMessage,
          user_email: selected.user_email,
          user_name: selected.user_name || "Visiteur",
          subject: selected.subject,
          is_public: !selected.user_id, // ticket public = pas d'user_id
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur lors de l'envoi");
      showNotification(data.warning ? "error" : "success", data.warning || "Réponse envoyée avec succès");
      setReplyMessage("");
      await fetchDetails(selected.id);
    } catch (error: unknown) {
      showNotification("error", errMessage(error));
    } finally {
      setReplyLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Mail}
        title="Support et tickets"
        subtitle="Gérez les demandes de support et les tickets utilisateurs"
        actions={
          !selected && (
            <>
              <GlassSegmentedControl
                size="sm"
                options={[
                  { id: "active", label: (<span className="flex items-center gap-1.5"><Inbox size={16} /> Tickets Actifs</span>) },
                  { id: "archived", label: (<span className="flex items-center gap-1.5"><Archive size={16} /> Archives</span>) },
                ]}
                value={viewMode}
                onChange={(v) => changeView(v as ViewMode)}
              />

              {viewMode === "archived" && (
                <GlassButton size="sm" variant="danger" disabled={purging} onClick={handlePurge}>
                  <Trash2 size={16} />
                  Supprimer les archives
                </GlassButton>
              )}
            </>
          )
        }
      />

      {/* Notification */}
      {notification && (
        <div
          className={`p-4 rounded-[20px] border flex items-center gap-3 shadow-sm ${
            notification.type === "success"
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {notification.type === "success" ? (
            <CheckMark size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          {notification.message}
        </div>
      )}

      {/* Main Content */}
      <div className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] overflow-hidden min-h-[500px]">
        {selected ? (
          <TicketDetail
            ticket={selected}
            replies={replies[selected.id] ?? null}
            replyMessage={replyMessage}
            replyLoading={replyLoading}
            onReplyChange={setReplyMessage}
            onReply={reply}
            onBack={back}
            onResolve={resolve}
            onArchive={archive}
            onDelete={remove}
          />
        ) : listed ? (
          <TicketList tickets={listed} viewMode={viewMode} onOpen={open} />
        ) : (
          <PageLoader />
        )}
      </div>
    </div>
  );
}
