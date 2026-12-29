"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Eye } from "lucide-react";
import Link from "@/components/AppLink";
import MathText from "@/components/MathText";
import Emblem3D from "@/components/Emblem3D";
import type { AdminUserDetail } from "@/lib/adminUserDetail";
import { formatDuration } from "@/lib/minigames/catalog";

const dateTimeFr = (v: string | null | undefined) => (v ? new Date(v).toLocaleString("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" }) : "—");
// Temps passé : réservé à l'admin, jamais affiché aux parents.
const timeLabel = (seconds: number | null) => (seconds ? ` · temps passé ${formatDuration(seconds)}` : "");

export default function UserAttemptsCard({ userId, exercises, quizzes, courses }: {
  userId: string | number;
  exercises: AdminUserDetail["exercise_attempts"];
  quizzes: AdminUserDetail["quiz_attempts"];
  courses: AdminUserDetail["course_progress"];
}) {
  const [showAttempts, setShowAttempts] = useState(false);
  return (
    <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-5">
      <button onClick={() => setShowAttempts(!showAttempts)} className="w-full flex items-center justify-between">
        <h2 className="text-xl font-bold text-[var(--greek-blue)] flex items-center gap-2">
          <Emblem3D kind="trophy" size={28} float={false} />Détail des tentatives ({exercises.length + quizzes.length + courses.length})
        </h2>
        {showAttempts ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
      </button>
      {showAttempts && (
        <div className="mt-4 space-y-5">
          <div>
            <p className="text-sm font-semibold text-gray-600 mb-2">Exercices ({exercises.length})</p>
            {exercises.length > 0 ? (
              <div className="space-y-1.5">
                {exercises.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 p-2.5 bg-gray-50 rounded-xl border border-[rgba(197,161,72,0.25)] text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-700 truncate"><MathText text={a.exercises?.title || "Exercice supprimé"} /></p>
                      <p className="text-xs text-gray-400">{dateTimeFr(a.completed_at || a.attempted_at)}{timeLabel(a.time_spent)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${a.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                        {a.score}/{a.total_points} ({a.score_percent}%)
                      </span>
                      {a.exercise_id && (
                        <Link
                          href={`/admin/users/attempt-review?userId=${userId}&kind=exercise&itemId=${a.exercise_id}`}
                          className="p-1 rounded-lg text-gray-400 hover:text-[var(--greek-blue)] hover:bg-[rgba(15,30,58,0.06)] transition-colors"
                          title="Voir la correction"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-xs text-gray-400 italic">Aucune tentative</p>}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-600 mb-2">Quiz ({quizzes.length})</p>
            {quizzes.length > 0 ? (
              <div className="space-y-1.5">
                {quizzes.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 p-2.5 bg-gray-50 rounded-xl border border-[rgba(197,161,72,0.25)] text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-700 truncate"><MathText text={a.quizzes?.title || "Quiz supprimé"} /></p>
                      <p className="text-xs text-gray-400">{dateTimeFr(a.completed_at)}{timeLabel(a.time_spent_seconds)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${a.passed ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                        {a.score}/{a.total_points} ({a.score_percent}%)
                      </span>
                      {a.quiz_id && (
                        <Link
                          href={`/admin/users/attempt-review?userId=${userId}&kind=quiz&itemId=${a.quiz_id}`}
                          className="p-1 rounded-lg text-gray-400 hover:text-[var(--greek-blue)] hover:bg-[rgba(15,30,58,0.06)] transition-colors"
                          title="Voir la correction"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-xs text-gray-400 italic">Aucune tentative</p>}
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-600 mb-2">Cours ({courses.length})</p>
            {courses.length > 0 ? (
              <div className="space-y-1.5">
                {courses.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 p-2.5 bg-gray-50 rounded-xl border border-[rgba(197,161,72,0.25)] text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-700 truncate"><MathText text={c.courses?.title || "Cours supprimé"} /></p>
                      <p className="text-xs text-gray-400">Chapitre {c.chapter_index + 1} · {c.completed_at ? dateTimeFr(c.completed_at) : "en cours"}{timeLabel(c.time_spent)}</p>
                    </div>
                    <span className={`shrink-0 text-xs font-bold px-2 py-0.5 rounded-full ${c.status === "completed" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                      {c.status === "completed" ? "Terminé" : "En cours"}
                    </span>
                  </div>
                ))}
              </div>
            ) : <p className="text-xs text-gray-400 italic">Aucune progression</p>}
          </div>
        </div>
      )}
    </div>
  );
}
