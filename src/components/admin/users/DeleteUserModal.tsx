"use client";

import { Trash2 } from "lucide-react";
import { orphanWarning } from "./orphanWarning";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import type { User } from "./types";

export default function DeleteUserModal({
  user, currentAuthId, childCount, onClose, onRemove, onRestore,
}: {
  user: User;
  currentAuthId: string;
  childCount: number;
  onClose: () => void;
  onRemove: () => void;
  onRestore: () => void;
}) {
  // La ligne disparaît tout de suite ; elle revient si le serveur refuse.
  const confirm = async () => {
    onRemove();
    onClose();
    const res = await fetch(`/api/admin/users?auth_id=${user.auth_id}&userId=${currentAuthId}`, { method: "DELETE" }).catch(() => null);
    const json = await res?.json().catch(() => null);
    if (!res?.ok) {
      onRestore();
      alert(json?.error || "Erreur lors de la suppression");
    } else if (json?.warning) alert(json.warning);
  };

  return (
    <GlassDialog
      title="Supprimer le compte"
      onClose={onClose}
      footer={
        <>
          <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
          <GlassButton size="sm" variant="danger" onClick={confirm}>
            <Trash2 size={15} /> Supprimer définitivement
          </GlassButton>
        </>
      }
    >
      <p className="text-sm text-gray-600">
        Supprimer définitivement le compte de <strong>{user.first_name} {user.last_name}</strong>{user.email && ` (${user.email})`} ?
        <br /><span className="text-red-500 font-medium">Cette action est irréversible.</span>
      </p>
      {childCount > 0 && <p className="text-sm text-amber-700 mt-3">{orphanWarning(childCount)}</p>}
    </GlassDialog>
  );
}
