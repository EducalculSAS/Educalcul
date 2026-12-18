import { FolderPlus, Sparkles, Upload } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";

/** Boutons d'en-tête communs aux pages admin de contenu. */
export function NewFolderButton({ onClick }: { onClick: () => void }) {
  return (
    <GlassButton size="sm" variant="outline" onClick={onClick}>
      <FolderPlus size={18} />
      Nouveau dossier
    </GlassButton>
  );
}

export function AiGenerateButton({ onClick }: { onClick: () => void }) {
  return (
    <GlassButton size="sm" variant="navy" onClick={onClick}>
      <Sparkles size={18} />
      Générer avec IA
    </GlassButton>
  );
}

export function ImportJsonButton({ onClick }: { onClick: () => void }) {
  return (
    <GlassButton size="sm" variant="ghost" onClick={onClick}>
      <Upload size={16} /> JSON
    </GlassButton>
  );
}
