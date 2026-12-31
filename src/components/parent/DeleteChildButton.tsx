"use client";

import { useState } from "react";
import LoaderDots from "@/components/LoaderDots";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import GlassIconButton from "@/components/ui/GlassIconButton";

/** Bouton de suppression d'un profil enfant : seule action mutante de
 * /parent/children, isolée en client island. La liste elle-même est rendue
 * côté serveur ; router.refresh() la recharge après suppression au lieu de
 * gérer un état local dupliqué. */
export default function DeleteChildButton({ childId, childName }: { childId: string; childName: string }) {
  const { error: toastError, info: toastInfo } = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (
      !(await confirm(
        `Supprimer le profil de ${childName} et toute sa progression ? Cette action est irréversible.`,
        { danger: true, title: `Supprimer le profil de ${childName}` }
      ))
    ) {
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch("/api/parent/delete-child", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Suppression impossible");
      if (data.warning) toastInfo(data.warning);
      router.refresh();
    } catch (error) {
      console.error("Error deleting child:", error);
      toastError(error instanceof Error ? error.message : "Une erreur est survenue lors de la suppression.");
      setDeleting(false);
    }
  };

  if (deleting) {
    return (
      <div className="w-9 h-9 flex items-center justify-center">
        <LoaderDots />
      </div>
    );
  }

  return (
    <GlassIconButton
      icon={Trash2}
      onClick={handleDelete}
      color="red"
      aria-label={`Supprimer le profil de ${childName}`}
    />
  );
}
