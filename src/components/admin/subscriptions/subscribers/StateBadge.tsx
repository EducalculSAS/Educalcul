import { STATE_LABELS, type SubscriberState } from "@/lib/subscriberStatus";

const TONES: Record<SubscriberState, string> = {
  actif: "bg-green-100 text-green-700",
  essai: "bg-blue-50 text-blue-700",
  offert: "bg-amber-100 text-amber-800",
  resilie: "bg-gray-100 text-gray-600",
  echu: "bg-gray-100 text-gray-500",
  impaye: "bg-red-50 text-red-600",
  gratuit: "bg-gray-100 text-gray-600",
};

export default function StateBadge({ state }: { state: SubscriberState }) {
  return <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-bold ${TONES[state]}`}>{STATE_LABELS[state]}</span>;
}
