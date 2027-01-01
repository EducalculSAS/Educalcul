"use client";

import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import LoaderDots from "@/components/LoaderDots";
import CheckMark from "@/components/ui/CheckMark";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { SCHOOL_LEVELS } from "@/lib/constants";
import type { ImportedContent } from "@/lib/jsonIO";
import { photoToDataUrl } from "@/lib/photoToDataUrl";
import { errMessage } from "@/lib/safeError";

type Photo = { file: File; state: "wait" | "work" | "done" | "error"; message?: string };

const MODES = [
  { id: "copy", label: "Copie fidèle" },
  { id: "variant", label: "Variante" },
];

/** Exercice depuis une photo. Une photo : l'exercice s'ouvre dans l'éditeur, rien n'est enregistré. Plusieurs : chacune devient un brouillon. */
export default function ExercisePhotoDialog({ defaultLevel, onOpen, onSaveDraft, onClose }: {
  defaultLevel?: string | null;
  onOpen: (data: ImportedContent) => Promise<void>;
  onSaveDraft: (data: ImportedContent) => Promise<void>;
  onClose: () => void;
}) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [mode, setMode] = useState("copy");
  const [level, setLevel] = useState(defaultLevel ?? "");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const closed = useRef(false);

  const add = (files: Iterable<File>) => {
    const images = [...files].filter((f) => f.type.startsWith("image/"));
    if (images.length) setPhotos((prev) => [...prev, ...images.map((file) => ({ file, state: "wait" as const }))]);
  };

  useEffect(() => {
    closed.current = false;
    const onPaste = (e: ClipboardEvent) => add(e.clipboardData?.files ?? []);
    window.addEventListener("paste", onPaste);
    return () => {
      closed.current = true;
      window.removeEventListener("paste", onPaste);
    };
  }, []);

  const mark = (file: File, state: Photo["state"], message?: string) =>
    setPhotos((prev) => prev.map((p) => (p.file === file ? { file, state, message } : p)));

  const read = async (file: File): Promise<ImportedContent> => {
    const res = await fetch("/api/admin/exercise-photo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: await photoToDataUrl(file), mode, level: level || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Lecture impossible, réessayez.");
    return data;
  };

  const start = async () => {
    setBusy(true);
    const single = photos.length === 1;
    for (const { file } of photos.filter((p) => p.state !== "done")) {
      if (closed.current) return;
      mark(file, "work");
      try {
        const data = await read(file);
        if (closed.current) return;
        if (single) {
          await onOpen(data);
          return onClose();
        }
        await onSaveDraft(data);
        mark(file, "done");
      } catch (err) {
        mark(file, "error", errMessage(err));
      }
    }
    setBusy(false);
  };

  const left = photos.filter((p) => p.state !== "done").length;
  return (
    <GlassDialog
      title="Exercice depuis une photo"
      onClose={onClose}
      footer={
        photos.length > 0 && left === 0
          ? <GlassButton variant="navy" size="sm" onClick={onClose}>Terminé</GlassButton>
          : <GlassButton variant="navy" size="sm" disabled={busy || left === 0} onClick={start}>{busy ? <>Lecture en cours <LoaderDots className="ml-2" /></> : "Créer l'exercice"}</GlassButton>
      }
    >
      <div className="space-y-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy) add(e.dataTransfer.files); }}>
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[rgba(197,161,72,0.4)] p-6 text-center">
          <GlassButton variant="outline" size="sm" className="gap-2" disabled={busy} onClick={() => inputRef.current?.click()}>
            <Camera size={16} aria-hidden="true" /> {photos.length ? "Ajouter une photo" : "Choisir une photo"}
          </GlassButton>
          <p className="text-sm text-gray-500">Vous pouvez aussi glisser ou coller une image. Plusieurs photos : un exercice en brouillon par photo.</p>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { add(e.target.files ?? []); e.target.value = ""; }} />
        </div>

        {photos.length > 0 && (
          <ul className="space-y-2">
            {photos.map((p, i) => (
              <li key={`${p.file.name}-${i}`} className="text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-[var(--greek-blue)]">{p.file.name}</span>
                  {p.state === "work" && <LoaderDots className="text-[var(--greek-blue)]" />}
                  {p.state === "done" && <CheckMark size={18} aria-label="Brouillon créé" />}
                </div>
                {p.state === "error" && <p role="alert" className="text-red-600">{p.message}</p>}
              </li>
            ))}
          </ul>
        )}

        <GlassSegmentedControl size="sm" options={MODES} value={mode} onChange={(id) => { if (!busy) setMode(id); }} />
        <label className="block text-sm font-semibold text-[var(--greek-blue)]">
          Niveau
          <select value={level} disabled={busy} onChange={(e) => setLevel(e.target.value)} className="mt-1.5 w-full rounded-xl px-4 py-2.5">
            <option value="">Deviné d&apos;après la photo</option>
            {SCHOOL_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </label>
        <p className="text-sm text-gray-500">Comptez environ une minute par photo. Relisez toujours les réponses avant de publier.</p>
      </div>
    </GlassDialog>
  );
}
