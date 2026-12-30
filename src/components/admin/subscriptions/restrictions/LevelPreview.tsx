"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import CheckMark from "@/components/ui/CheckMark";
import { buildContentAccess, type ItemRef } from "@/lib/access/openContent";
import type { PlanRules } from "@/lib/access/rules";
import { SCHOOL_LEVELS } from "@/lib/constants";
import { compareCourseOrder } from "@/lib/courseOrder";
import type { PreviewCatalog } from "@/lib/previewCatalog";
import { FIELD, LABEL, send } from "../shared";

/** Cours par cours, ce que les règles (même non enregistrées) ouvrent sur les contenus publiés d'un niveau. */
export default function LevelPreview({ rules }: { rules: PlanRules }) {
  const [level, setLevel] = useState("");
  const [catalogs, setCatalogs] = useState<Record<string, PreviewCatalog | { error: string }>>({});

  const choose = async (next: string) => {
    setLevel(next);
    if (!next || (catalogs[next] && !("error" in catalogs[next]))) return;
    // Rangé sous son niveau : une réponse en retard ne remplace pas l'affichage d'un autre.
    const { data, error } = await send<PreviewCatalog>(`/api/admin/plan-rules/preview?level=${next}`, "GET");
    setCatalogs((c) => ({ ...c, [next]: data ?? { error: error! } }));
  };

  return (
    <div>
      <label className={LABEL} htmlFor="preview-level">Aperçu sur un niveau</label>
      <select id="preview-level" value={level} onChange={(e) => void choose(e.target.value)} className={FIELD}>
        <option value="">Choisir un niveau…</option>
        {SCHOOL_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
      </select>
      {level && !catalogs[level] && <p className="appear-late text-sm text-gray-400 mt-2">Calcul en cours…</p>}
      {level && catalogs[level] && ("error" in catalogs[level]
        ? <p className="text-sm text-red-600 mt-2">{catalogs[level].error}</p>
        : <PreviewList catalog={catalogs[level]} rules={rules} />)}
    </div>
  );
}

function PreviewList({ catalog, rules }: { catalog: PreviewCatalog; rules: PlanRules }) {
  const access = buildContentAccess(rules, catalog.courses, catalog.exercises, catalog.quizzes);
  const byCourse = (items: ItemRef[], can: (i: ItemRef) => boolean) => {
    const map = new Map<string, { open: number; total: number }>();
    for (const item of items) {
      const entry = map.get(String(item.course_id)) ?? { open: 0, total: 0 };
      entry.total++;
      if (can(item)) entry.open++;
      map.set(String(item.course_id), entry);
    }
    return map;
  };
  const exercises = byCourse(catalog.exercises, access.canExercise);
  const quizzes = byCourse(catalog.quizzes, access.canQuiz);
  const sum = (m: Map<string, { open: number; total: number }>) => [...m.values()].reduce((a, v) => [a[0] + v.open, a[1] + v.total], [0, 0]);
  const [exOpen, exTotal] = sum(exercises);
  const [quizOpen, quizTotal] = sum(quizzes);
  const openCourses = rules.lessons_per_course === 0 ? 0 : catalog.courses.filter((c) => access.canCourse(c.id)).length;

  if (!catalog.courses.length) return <p className="text-sm text-gray-500 mt-2">Aucun cours publié à ce niveau.</p>;
  return (
    <div className="mt-3">
      <p className="text-sm font-semibold text-gray-800">{openCourses} cours ouverts sur {catalog.courses.length} · {exOpen} exercices sur {exTotal} · {quizOpen} quiz sur {quizTotal}</p>
      <div className="mt-2 max-h-96 overflow-y-auto space-y-3 pr-1">
        {catalog.folders.map((folder) => (
          <div key={folder.id}>
            <p className="text-xs font-bold text-[var(--greek-bronze)]">{folder.name}</p>
            <ul>
              {catalog.courses.filter((c) => c.folder_id === folder.id).sort(compareCourseOrder).map((c) => {
                const open = access.canCourse(c.id) && rules.lessons_per_course !== 0;
                const ex = exercises.get(String(c.id));
                const qz = quizzes.get(String(c.id));
                return (
                  <li key={c.id} className="flex items-center gap-2 py-1 text-sm">
                    {open ? <CheckMark size={14} aria-label="Ouvert" className="shrink-0" /> : <Lock size={14} aria-label="Fermé" className="shrink-0 text-gray-400" />}
                    <span className={`min-w-0 flex-1 truncate ${open ? "text-gray-800" : "text-gray-400"}`}>{c.title}</span>
                    <span className="text-xs text-gray-500 shrink-0">ex. {ex?.open ?? 0}/{ex?.total ?? 0} · quiz {qz?.open ?? 0}/{qz?.total ?? 0}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
