import { AlertCircle } from "lucide-react";

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Ouvert: "bg-red-100 text-red-800 border-red-200",
    "En cours": "bg-yellow-100 text-yellow-800 border-yellow-200",
    Répondu: "bg-blue-100 text-blue-800 border-blue-200",
    Résolu: "bg-green-100 text-green-800 border-green-200",
  };
  return (
    <span
      className={`px-2 py-1 rounded-full text-xs font-semibold border ${
        styles[status] || "bg-gray-100 text-gray-800"
      }`}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  if (priority === "high") {
    return (
      <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200 flex items-center gap-1">
        <AlertCircle size={10} /> Prioritaire
      </span>
    );
  }
  return null;
}
