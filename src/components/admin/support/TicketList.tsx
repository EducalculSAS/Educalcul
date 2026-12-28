import Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import { PriorityBadge, StatusBadge } from "./TicketBadges";
import type { Ticket } from "./types";

export default function TicketList({ tickets, viewMode, onOpen }: { tickets: Ticket[]; viewMode: "active" | "archived"; onOpen: (ticket: Ticket) => void }) {
  return (
    <div className="overflow-x-auto overflow-y-hidden">
      <table className="w-full text-left border-collapse">
        <thead className="bg-gray-50 border-b border-[rgba(197,161,72,0.25)]">
          <tr>
            <th className="px-6 py-4 text-xs font-bold text-gray-500">
              Sujet
            </th>
            <th className="px-6 py-4 text-xs font-bold text-gray-500">
              Utilisateur
            </th>
            <th className="px-6 py-4 text-xs font-bold text-gray-500">
              Statut
            </th>
            <th className="px-6 py-4 text-xs font-bold text-gray-500">
              Date
            </th>
            <th className="px-6 py-4 text-xs font-bold text-gray-500 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {tickets.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="px-6 py-12 text-center text-gray-500"
              >
                <Emblem3D kind="inbox" size={72} className="mx-auto mb-3" />
                Aucun ticket {viewMode === "active"
                  ? "actif"
                  : "archivé"}{" "}
                trouvé.
              </td>
            </tr>
          ) : (
            tickets.map((ticket) => (
              <tr
                key={ticket.id}
                className="hover:bg-blue-50/30 transition-colors cursor-pointer"
                onClick={() => onOpen(ticket)}
              >
                <td className="px-6 py-4">
                  <div className="font-semibold text-gray-800">
                    {ticket.subject}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    #{ticket.id}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="text-sm text-gray-700">
                      {ticket.user_name || "Utilisateur"}
                    </div>
                    {!ticket.user_id && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 border border-amber-200">Public</span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500">
                    {ticket.user_email}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={ticket.status} />
                    <PriorityBadge priority={ticket.priority} />
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {new Date(ticket.updated_at).toLocaleDateString(
                    "fr-FR",
                    { timeZone: "Europe/Paris", day: "2-digit", month: "short", year: "numeric" }
                  )}
                  <div className="text-xs text-gray-400">
                    {new Date(ticket.updated_at).toLocaleTimeString(
                      "fr-FR",
                      { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <GlassButton size="sm" variant="ghost" onClick={() => onOpen(ticket)}>
                    Voir
                  </GlassButton>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
