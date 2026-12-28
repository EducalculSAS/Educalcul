import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import { plural } from "@/lib/plural";
import type { DeletionSummary } from "@/lib/contentSummary";

/** Confirmation avant d'envoyer plusieurs contenus à la corbeille (dossier plein ou sélection). */
export default function DeletionDialog({
  title,
  intro,
  noun,
  summary,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  intro: string;
  /** « cours », « exercice » ou « quiz ». */
  noun: string;
  summary: DeletionSummary;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { total, published, titles, subfolders } = summary;
  const items = plural(total, noun, /[sz]$/.test(noun) ? noun : `${noun}s`);
  return (
    <GlassDialog
      title={title}
      onClose={onCancel}
      footer={
        <>
          <GlassButton size="sm" variant="ghost" onClick={onCancel}>Annuler</GlassButton>
          <GlassButton size="sm" variant="danger" onClick={onConfirm}>{confirmLabel}</GlassButton>
        </>
      }
    >
      <p className="text-sm text-gray-600">
        {intro} <strong>{items}</strong>
        {subfolders > 0 && <> et <strong>{plural(subfolders, "sous-dossier")}</strong></>}
        {published > 0 && <>, dont <strong className="text-red-600">{plural(published, "publié")}</strong></>}.
      </p>
      {titles.length > 0 && (
        <ul className="mt-3 list-disc pl-5 text-sm text-gray-700">
          {titles.map((t, i) => <li key={i} className="break-words">{t}</li>)}
          {total > titles.length && <li className="list-none text-gray-500">… et {plural(total - titles.length, "autre")}</li>}
        </ul>
      )}
      <p className="mt-3 text-sm text-gray-500">Tout ira dans la corbeille, restaurable pendant 30 jours.</p>
    </GlassDialog>
  );
}
