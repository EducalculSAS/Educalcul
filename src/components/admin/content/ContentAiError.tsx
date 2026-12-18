import { X, XCircle } from "lucide-react";
import GlassIconButton from "@/components/ui/GlassIconButton";

/** Bandeau d'erreur affiché quand une génération IA n'a pas pu démarrer. */
export default function ContentAiError({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex items-start gap-2">
      <XCircle size={18} className="flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="font-semibold">Erreur IA</p>
        <p className="opacity-90">{message}</p>
      </div>
      <GlassIconButton icon={X} onClick={onClose} color="red" size="sm" aria-label="Fermer" />
    </div>
  );
}
