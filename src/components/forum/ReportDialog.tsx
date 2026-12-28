"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassRadio from "@/components/ui/GlassRadio";
import { useToast } from "@/components/Toast";
import { forumApi } from "./forumApi";
import { ForumDialog } from "./ForumBits";

const REASONS = ["Propos blessants ou irrespectueux", "Spam ou publicité", "Informations personnelles", "Hors sujet", "Autre"];

export default function ReportDialog({ target, onClose }: { target: { type: "post" | "comment"; id: number }; onClose: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const send = () => {
    onClose();
    forumApi
      .report({ type: target.type, targetId: target.id, reason: details.trim() ? `${reason} : ${details.trim()}` : reason })
      .then(() => toast.success("Merci, l'équipe va examiner ce signalement."))
      .catch((e: Error) => toast.error(e.message));
  };
  return (
    <ForumDialog
      title={target.type === "post" ? "Signaler ce sujet" : "Signaler cette réponse"}
      onClose={onClose}
      footer={
        <>
          <GlassButton variant="ghost" size="sm" onClick={onClose}>Annuler</GlassButton>
          <GlassButton variant="danger" size="sm" onClick={send}><Flag className="w-4 h-4" /> Signaler</GlassButton>
        </>
      }
    >
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-[var(--greek-blue)] mb-2">Pourquoi ?</legend>
        {REASONS.map((r) => (
          <label key={r} className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border cursor-pointer text-sm transition-colors ${reason === r ? "border-[var(--greek-blue)] bg-[rgba(15,30,58,0.04)]" : "border-[rgba(197,161,72,0.25)] hover:bg-[var(--greek-cream)]"}`}>
            <GlassRadio name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
            {r}
          </label>
        ))}
      </fieldset>
      <textarea
        value={details}
        onChange={(e) => setDetails(e.target.value.slice(0, 500))}
        placeholder="Précisions (facultatif)"
        rows={3}
        className="mt-4 w-full px-4 py-3 rounded-2xl border border-[rgba(197,161,72,0.3)] text-sm outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/25"
      />
    </ForumDialog>
  );
}
