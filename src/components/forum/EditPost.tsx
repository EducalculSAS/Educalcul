"use client";

import { useState } from "react";
import GlassButton from "@/components/ui/GlassButton";
import { Composer } from "./ForumBits";

const CONTENT_MAX = 5000;

export default function EditPost({
  initial, onCancel, onSave,
}: {
  initial: { title: string; content: string }; onCancel: () => void; onSave: (t: { title: string; content: string }) => void;
}) {
  const [title, setTitle] = useState(initial.title);
  const [content, setContent] = useState(initial.content);
  const save = () => onSave({ title: title.trim(), content: content.trim() });
  return (
    <div className="space-y-3">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value.slice(0, 150))}
        aria-label="Titre du sujet"
        className="w-full px-4 py-2.5 rounded-xl border border-[rgba(197,161,72,0.3)] text-lg font-semibold text-[var(--greek-blue)] outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/25"
      />
      <Composer label="Message du sujet" value={content} onChange={setContent} max={CONTENT_MAX} placeholder="" minRows={6} />
      <div className="flex justify-end gap-2">
        <GlassButton variant="ghost" size="sm" onClick={onCancel}>Annuler</GlassButton>
        <GlassButton variant="navy" size="sm" onClick={save} disabled={title.trim().length < 5 || !content.trim()}>Enregistrer</GlassButton>
      </div>
    </div>
  );
}
