"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Pencil, SlidersHorizontal, Trash2 } from "lucide-react";
import LoaderDots from "@/components/LoaderDots";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import GlassMenu from "@/components/ui/GlassMenu";

/** Actions secondaires d'une fiche enfant (« Mes enfants »), regroupées sous « … ». */
export default function ChildCardMenu({ childId, childName }: { childId: string; childName: string }) {
  const { error: toastError, info: toastInfo } = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    if (!(await confirm(
      `Supprimer le profil de ${childName} et toute sa progression ? Cette action est irréversible.`,
      { danger: true, confirmLabel: "Supprimer", title: `Supprimer le profil de ${childName}` },
    ))) return;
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

  if (deleting) return <div className="w-9 h-9 flex items-center justify-center"><LoaderDots /></div>;

  return (
    <GlassMenu
      label={`Actions du profil de ${childName}`}
      size="md"
      side="top"
      items={[
        { label: "Bulletin", icon: FileText, onSelect: () => router.push(`/parent/child/${childId}/bulletin`) },
        { label: "Objectifs et repos", icon: SlidersHorizontal, onSelect: () => router.push(`/parent/child/${childId}`) },
        { label: "Modifier le profil", icon: Pencil, onSelect: () => router.push(`/parent/edit-child/${childId}`) },
        { label: "Supprimer le profil", icon: Trash2, danger: true, onSelect: remove },
      ]}
    />
  );
}
