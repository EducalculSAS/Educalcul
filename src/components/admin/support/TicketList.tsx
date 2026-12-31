import Emblem3D from "@/components/Emblem3D";
import { PriorityBadge, StatusBadge } from "./TicketBadges";
import type { Ticket } from "./types";

const paris = { timeZone: "Europe/Paris" } as const;

/** Une ligne par ticket, toute la ligne ouvre le détail : rien à faire défiler sur téléphone. */
export default function TicketList({ tickets, viewMode, onOpen }: { tickets: Ticket[]; viewMode: "active" | "archived"; onOpen: (ticket: Ticket) => void }) {
  if (tickets.length === 0) {
    return (
      <div className="px-6 py-12 text-center text-sm text-gray-500">
        <Emblem3D kind="inbox" size={72} className="mx-auto mb-3" />
        Aucun ticket {viewMode === "active" ? "actif" : "archivé"}.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-gray-100">
      {tickets.map((ticket) => (
        <li key={ticket.id}>
          <button type="button" onClick={() => onOpen(ticket)} className="w-full text-left px-4 sm:px-6 py-4 hover:bg-gray-50 transition-colors flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
            <span className="flex-1 min-w-0">
              <span className="block font-semibold text-sm text-gray-800 break-words">{ticket.subject}</span>
              <span className="block text-xs text-gray-500 break-all">
                #{ticket.id} · {ticket.user_name || "Utilisateur"}{ticket.user_email ? ` · ${ticket.user_email}` : ""}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              {!ticket.user_id && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">Public</span>}
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <span className="text-xs text-gray-400">
                {new Date(ticket.updated_at).toLocaleString("fr-FR", { ...paris, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
