"use client";

import CheckMark from "@/components/ui/CheckMark";
import MathText from "@/components/MathText";
import { useKatexIn } from "@/lib/useKatexIn";
import Emblem3D from "@/components/Emblem3D";
import { useRef } from "react";
import { Play, Lock } from "lucide-react";
import Image from "next/image";
import GlassButton from "@/components/ui/GlassButton";
import { compareCourseOrder } from "@/lib/courseOrder";
import FolderBrowser from "@/components/child/content/FolderBrowser";
import { useFolderNavigation, type CatalogFolder } from "@/components/child/content/useFolderNavigation";

interface CourseRow {
  id: string; folder_id: number | null; title: string; description?: string;
  thumbnail_url?: string; subject?: string; lesson_count?: number;
  chapter_order?: number | null; is_theme_summary?: boolean | null;
}
type CourseProgress = Record<string, { status: string; pct: number }>;

/** Navigation par dossiers + grille de cours. Données chargées côté serveur ;
 * reste un client island pour la navigation instantanée entre dossiers
 * (sessionStorage) et le rendu KaTeX des titres/descriptions (chargé depuis
 * un CDN au montage, comme avant). */
export default function CoursesCatalog({
  allFolders, allCourses, levelFolderId, rootFolderIds, courseProgress, planLockedIds = [], openLessons = -1, initialFolderId,
}: {
  initialFolderId: number | null;
  /** Cours fermés par la formule (le serveur refuse aussi de les ouvrir). */
  planLockedIds?: string[];
  /** Leçons ouvertes par cours (-1 : toutes). */
  openLessons?: number;
  allFolders: CatalogFolder[];
  allCourses: CourseRow[];
  levelFolderId: number | null;
  /** Plusieurs niveaux visibles : un dossier racine par niveau (voir resolveLevelScope). */
  rootFolderIds?: number[] | null;
  courseProgress: CourseProgress;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const planLocked_ = new Set(planLockedIds);
  const nav = useFolderNavigation({ allFolders, levelFolderId, rootFolderIds, storageKey: "child_cours_folder", initialFolderId });
  const { displayParentId, currentFolders } = nav;
  // Ordre pédagogique réglé par l'admin (chapter_order, initialisé depuis le
  // programme : thème puis chapitre). Un cours sans ordre va en FIN de liste
  // — `?? 0` le plaçait en tête — et les ex æquo se départagent par titre.
  const currentCourses = allCourses
    .filter((c) => (c.folder_id ?? null) === displayParentId)
    .sort(compareCourseOrder);

  // Formules rendues en place, sans masquer la page (avant : opacité 0 puis 1,
  // la page « clignotait » à chaque mise à jour).
  useKatexIn(gridRef, [displayParentId, allCourses]);

  return (
    <FolderBrowser
      nav={nav}
      allFolders={allFolders}
      rootFolderIds={rootFolderIds}
      hasItems={currentCourses.length > 0}
      emptyEmblem="book"
      emptyText="Reviens plus tard pour découvrir de nouveaux contenus."
      containerRef={gridRef}
    >
      {currentCourses.map((course, index) => {
        const prog = courseProgress[course.id];
        const isCompleted = prog?.status === "completed" || (prog?.pct ?? 0) >= 100;
        const isInProgress = !isCompleted && prog && prog.pct > 0;
        const totalL = course.lesson_count ?? 0;
        const donePct = prog?.pct ?? 0;

        // Chaque cours d'un thème doit être lu dans l'ordre : le premier
        // est toujours accessible, les suivants se débloquent seulement
        // une fois le cours précédent terminé (checklist comprise, voir
        // le blocage déjà en place dans CourseViewer). "Terminé" est déjà
        // strictement défini par l'avancée jusqu'à la dernière leçon.
        const previousCourse = index > 0 ? currentCourses[index - 1] : null;
        const previousProg = previousCourse ? courseProgress[previousCourse.id] : null;
        const previousCompleted = previousProg?.status === "completed" || (previousProg?.pct ?? 0) >= 100;
        const planLocked = planLocked_.has(String(course.id));
        // Un cours dont des leçons sont fermées ne peut pas être terminé : il ne bloque pas le suivant.
        const isLocked = planLocked || (openLessons < 0 && index > 0 && !previousCompleted);

        return (
          <div
            key={course.id}
            className={`group bg-white rounded-[20px] shadow-sm border-2 transition-all duration-300 overflow-hidden flex flex-col h-full animate-fade-bounce ${isLocked ? "opacity-60" : "hover:shadow-xl hover:-translate-y-1"} ${isCompleted ? "border-green-400" : "border-[rgba(197,161,72,0.25)]"}`}
            style={{ animationDelay: `${Math.min(currentFolders.length + index, 6) * 30}ms` }}
          >
            <div className="relative h-48 bg-gray-100 overflow-hidden">
              {course.thumbnail_url ? (
                <Image src={course.thumbnail_url} alt={course.title} fill sizes="(max-width: 768px) 100vw, 33vw" className={`object-cover transition-transform duration-500 ${isLocked ? "grayscale" : "group-hover:scale-110"}`} />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-[var(--greek-blue)]">
                  <Emblem3D kind="book" size={88} float={false} onDark />
                </div>
              )}
              <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-[var(--greek-blue)] shadow-sm">
                {course.subject || "Mathématiques"}
              </div>
              {isCompleted && (
                <div className="absolute top-4 left-4 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-sm flex items-center gap-1">
                  <CheckMark className="w-3 h-3" /> Terminé
                </div>
              )}
              {isLocked && (
                <div className="absolute inset-0 bg-[var(--greek-blue)]/50 flex items-center justify-center">
                  <Emblem3D kind="lock" size={64} float={false} onDark />
                </div>
              )}
            </div>

            <div className="p-6 flex flex-col flex-grow">
              <h3 className="text-xl font-bold text-[var(--greek-blue)] mb-2 line-clamp-2"><MathText text={course.title} /></h3>
              <p className="text-gray-600 text-sm mb-4 line-clamp-3 flex-grow">
                {planLocked ? "Ce cours fait partie des formules Solo et Family. Demande à tes parents." : isLocked ? "Termine le cours précédent pour débloquer celui-ci." : (course.description || "Découvre ce chapitre.")}
              </p>

              {!planLocked && openLessons >= 0 && totalL > openLessons && (
                <p className="mb-4 flex items-center gap-1.5 text-xs font-semibold text-gray-500">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  {openLessons === 1 ? "1re leçon ouverte" : `${openLessons} leçons ouvertes`} sur {totalL}
                </p>
              )}

              {isInProgress && (
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{donePct}% complété</span>
                    {totalL > 0 && <span>{Math.round((donePct * totalL) / 100)}/{totalL} leçons</span>}
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[var(--greek-gold)] rounded-full transition-all" style={{ width: `${donePct}%` }} />
                  </div>
                </div>
              )}

              <div className="mt-auto">
                <GlassButton
                  href={isLocked ? undefined : `/child/cours/${course.id}`}
                  variant={isLocked ? "outline" : "navy"} fullWidth size="sm"
                  disabled={isLocked}
                >
                  {isLocked ? (
                    <>
                      <Lock className="w-4 h-4" />
                      {planLocked ? "Formule Solo ou Family" : "Verrouillé"}
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      {isCompleted ? "Revoir" : isInProgress ? "Reprendre" : "Commencer"}
                    </>
                  )}
                </GlassButton>
              </div>
            </div>
          </div>
        );
      })}
    </FolderBrowser>
  );
}
