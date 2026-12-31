"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Save, Lock } from "lucide-react";
import { authHeaders } from "@/lib/authHeaders";
import { parisDay } from "@/lib/parisDate";
import LoaderDots from "@/components/LoaderDots";
import GlassButton from "@/components/ui/GlassButton";
import { useConfirm } from "@/components/ConfirmDialog";
import { RULES_BY_GAME_TYPE, GAME_TYPES, type MinigameType, type AnswerType } from "@/lib/minigames/gameTypes";

type Question = { prompt: string; answer: number | string };
type Sheet = {
  id: string;
  palier_code: string;
  tier: "free" | "premium";
  questions: Question[];
  status: string;
  is_archived: boolean;
  language?: string | null;
};

function TierCard({ gameType, answerType, palierCode, freeQuestionCount, sheet, date, onChanged }: {
  gameType: MinigameType;
  answerType: AnswerType;
  palierCode: string;
  freeQuestionCount: number;
  sheet: Sheet | undefined;
  date: string;
  onChanged: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Question[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirm = useConfirm();

  const failure = async (res: Response | null, fallback: string) => (await res?.json().catch(() => null))?.error || fallback;

  const questions = editing ?? sheet?.questions ?? [];
  const dirty = editing !== null;

  const startEdit = () => setEditing(sheet?.questions ? sheet.questions.map((q) => ({ ...q })) : []);
  const updateQuestion = (i: number, patch: Partial<Question>) => {
    setEditing((prev) => (prev ? prev.map((q, idx) => (idx === i ? { ...q, ...patch } : q)) : prev));
  };

  const save = async () => {
    if (!sheet || !editing) return;
    setBusy(true);
    setError(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/admin/minigames/daily-sheets/${sheet.id}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ questions: editing }),
      }).catch(() => null);
      if (res?.ok) {
        await onChanged();
        setEditing(null);
      } else setError(await failure(res, "L'enregistrement a échoué."));
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async () => {
    if (sheet && !(await confirm("Régénérer remplace les 5 questions de ce palier, retouches comprises. Continuer ?"))) return;
    setBusy(true);
    setError(null);
    try {
      const headers = await authHeaders();
      const res = await fetch("/api/admin/minigames/daily-sheets", {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ gameType, palierCode, date, tier: "free" }),
      }).catch(() => null);
      if (res?.ok) {
        await onChanged();
        setEditing(null);
      } else setError(await failure(res, "La génération a échoué."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border rounded-xl p-3" style={{ borderColor: "rgba(15,30,58,0.1)" }}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--greek-blue)" }}>
          5 questions du jour
          {sheet?.language && <span className="normal-case font-normal text-gray-400">({sheet.language})</span>}
        </span>
        <div className="flex items-center gap-1.5">
          {dirty && (
            <GlassButton size="sm" variant="gold" disabled={busy} onClick={save}>
              <Save className="w-3.5 h-3.5" /> Enregistrer
            </GlassButton>
          )}
          <GlassButton size="sm" variant="ghost" disabled={busy} onClick={regenerate}>
            <RefreshCw className="w-3.5 h-3.5" /> {sheet ? "Régénérer" : "Générer"}
          </GlassButton>
        </div>
      </div>

      {error && <p role="alert" className="text-xs text-red-600 mb-2">{error}</p>}

      {questions.length === 0 ? (
        <p className="text-xs text-gray-400 py-2">Pas encore généré pour ce jour.</p>
      ) : (
        <div className="space-y-1.5">
          {questions.map((q, i) => (
            <div key={i} className="flex items-center gap-1.5">
              {i >= freeQuestionCount && <Lock className="w-3 h-3 shrink-0" style={{ color: "var(--greek-gold)" }} aria-label="Premium uniquement" />}
              <input
                value={q.prompt}
                onChange={(e) => { if (!dirty) startEdit(); updateQuestion(i, { prompt: e.target.value }); }}
                className="flex-1 text-xs border rounded-lg px-2 py-1"
                style={{ borderColor: "rgba(15,30,58,0.12)" }}
              />
              <input
                type={answerType === "number" ? "number" : "text"}
                value={q.answer}
                onChange={(e) => {
                  if (!dirty) startEdit();
                  updateQuestion(i, { answer: answerType === "number" ? Number(e.target.value) : e.target.value });
                }}
                className="w-20 text-xs border rounded-lg px-2 py-1 font-bold"
                style={{ borderColor: "rgba(15,30,58,0.12)", color: "var(--greek-gold)" }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminDailySheetsPanel({ gameType }: { gameType: MinigameType }) {
  const [date, setDate] = useState(parisDay());
  // Une entrée par (jour, jeu) : un choix déjà vu s'affiche aussitôt puis est relu.
  const [seen, setSeen] = useState<Record<string, Sheet[]>>({});
  const key = `${date}|${gameType}`;
  const sheets = seen[key] ?? [];
  const loading = !seen[key];

  const load = async () => {
    const headers = await authHeaders();
    const res = await fetch(`/api/admin/minigames/daily-sheets?date=${date}&gameType=${gameType}`, { headers }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    setSeen((prev) => (data ? { ...prev, [key]: data.sheets || [] } : { ...prev, [key]: prev[key] ?? [] }));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, gameType]);

  const byPalier = (code: string) => sheets.find((s) => s.palier_code === code && s.tier === "free");

  const rules = RULES_BY_GAME_TYPE[gameType];
  const config = GAME_TYPES[gameType];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-sm text-gray-500">
          Contenu du jour par palier, généré automatiquement chaque soir, modifiable ici si besoin.
          Les <Lock className="inline w-3 h-3 -mt-0.5" style={{ color: "var(--greek-gold)" }} /> {config.freeQuestionCount + 1}ᵉ à 5ᵉ questions sont réservées au premium.
        </p>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="text-sm border rounded-lg px-2 py-1.5"
          style={{ borderColor: "rgba(15,30,58,0.15)" }}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><LoaderDots /></div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {rules.map((rule) => {
            const sheet = byPalier(rule.code);
            return (
              <div key={rule.code} className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] p-4">
                <h3 className="font-bold text-[var(--greek-blue)] mb-3">{rule.label}</h3>
                <TierCard key={key} gameType={gameType} answerType={config.answerType} palierCode={rule.code} freeQuestionCount={config.freeQuestionCount} sheet={sheet} date={date} onChanged={load} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
