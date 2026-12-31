import { Loader2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: React.ReactNode;
  confirmLabel: string;
  confirmVariant?: React.ComponentProps<typeof GlassButton>["variant"];
  loading?: boolean;
  children?: React.ReactNode;
}

export default function ConfirmModal({ open, onClose, onConfirm, title, description, confirmLabel, confirmVariant, loading, children }: Props) {
  if (!open) return null;
  return (
    <GlassDialog
      title={title}
      onClose={onClose}
      footer={
        <>
          <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
          <GlassButton size="sm" variant={confirmVariant || "danger"} disabled={loading} onClick={onConfirm}>
            {loading && <Loader2 size={14} className="animate-spin" />}{confirmLabel}
          </GlassButton>
        </>
      }
    >
      <div className="space-y-4">
        {description && <p className="text-sm text-gray-600">{description}</p>}
        {children}
      </div>
    </GlassDialog>
  );
}
