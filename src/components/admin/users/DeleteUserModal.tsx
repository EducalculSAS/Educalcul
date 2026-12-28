"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import type { User } from "./types";

export default function DeleteUserModal({
  user, currentAuthId, onClose, onDeleted, onDone,
}: {
  user: User;
  currentAuthId: string;
  onClose: () => void;
  onDeleted: (id: string) => void;
  onDone: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const confirm = async () => {
    setSubmitting(true);
    const res = await fetch(`/api/admin/users?auth_id=${user.auth_id}&userId=${currentAuthId}`, { method: "DELETE" });
    if (res.ok) {
      onDeleted(user.id);
      const json = await res.json().catch(() => null);
      if (json?.warning) alert(json.warning);
    }
    onDone();
    onClose();
  };

  return (
    <GlassDialog
      title="Supprimer le compte"
      onClose={onClose}
      footer={
        <>
          <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
          <GlassButton size="sm" variant="danger" disabled={submitting} onClick={confirm}>
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}<Trash2 size={15} /> Supprimer définitivement
          </GlassButton>
        </>
      }
    >
      <p className="text-sm text-gray-600">
        Supprimer définitivement le compte de <strong>{user.first_name} {user.last_name}</strong> ({user.email}) ?
        <br /><span className="text-red-500 font-medium">Cette action est irréversible.</span>
      </p>
    </GlassDialog>
  );
}
