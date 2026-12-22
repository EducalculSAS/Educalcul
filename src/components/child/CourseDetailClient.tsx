"use client";
/* eslint-disable @next/next/no-img-element -- images à adresse libre ou data: saisies par l'admin (miniatures, aperçus, énoncés) : next/image ne peut pas les optimiser */

import CheckMark from "@/components/ui/CheckMark";
import MathText from "@/components/MathText";
import Emblem3D from "@/components/Emblem3D";
import StateScreen from "@/components/StateScreen";
import type { Chapter } from "@/components/admin/CourseBuilder";
import { useKatexIn } from "@/lib/useKatexIn";
import { useState, useEffect, useRef } from "react";
import { Play, Clock, BookOpen } from "lucide-react";
import AppLoader from "@/components/AppLoader";
import dynamic from "next/dynamic";
import { preloadWhenIdle } from "@/lib/preloadWhenIdle";

// Le lecteur (formules, figures, correction) ne sert qu'après « Commencer » : chargé à part pour que la page d'aperçu
// s'affiche vite sur téléphone, puis préchargé pendant les temps morts pour que le clic reste instantané.
const loadCourseViewer = () => import("@/components/viewers/CourseViewer");
const CourseViewer = dynamic(loadCourseViewer, { ssr: false, loading: () => <AppLoader /> });
import { FullscreenViewer, useReaderOpen, DetailBackButton, HeroCaption } from "@/components/child/content/DetailParts";
import { useAITutor } from "@/contexts/AITutorContext";
import GlassButton from "@/components/ui/GlassButton";
import DifficultyBadge from "@/components/DifficultyBadge";
import { difficultyBorderClass } from "@/lib/difficultyLevels";
import { supabase } from "@/lib/supabaseClient";

/** Page de détail cours : le contenu arrive en props quand id !== "preview"
 * (aperçu admin transmis via une ligne content_previews, cf. la page
 * serveur). La progression (resumeInfo) vient de la même route serveur que
 * CourseViewer, plus de copie locale. */
/** Cours tel que chargé par la page serveur (ou par l'aperçu admin). `blocks` sur un chapitre vient d'anciennes versions du contenu. */
export interface CourseDetail {
  id?: string | number;
  title: string;
  description?: string | null;
  level?: string | null;
  subject?: string | null;
  thumbnail_url?: string | null;
  estimated_time?: number | null;
  difficulty_level?: string | null;
  content_json: (Chapter & { blocks?: { content?: string; text?: string }[] })[] | null;
}

export default function CourseDetailClient({
  courseId,
  initialCourse,
}: {
  courseId: string;
  initialCourse: CourseDetail | null;
}) {
  useEffect(() => preloadWhenIdle(loadCourseViewer), []);
  const { setPageContext, clearContext } = useAITutor();
  const isPreview = courseId === "preview";

  const [loading] = useState(false);
  const [course] = useState(initialCourse);
  const [resumeInfo, setResumeInfo] = useState<{ pct: number; chapterIndex: number; status: string } | null>(null);
  const [started, setStarted] = useReaderOpen();
  const [progressKnown, setProgressKnown] = useState(isPreview);
  const contentRef = useRef<HTMLDivElement>(null);

  // Progression (serveur) + contexte AI tutor.
  useEffect(() => {
    if (!course || isPreview) return;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;
        const res = await fetch(`/api/child/courses/${courseId}/progress?userId=${session.user.id}`);
        const data = await res.json();
        const p = data?.progress;
        const done = p?.lessonsCompleted || [];
        const chIdx = typeof p?.lastChapterIndex === "number" ? p.lastChapterIndex : 0;
        const totalL = (course.content_json || []).reduce((a, ch) => a + (ch.lessons?.length || 0), 0);
        const pct = totalL > 0 ? Math.round((done.length / totalL) * 100) : 0;
        const status = data?.status || "not_started";
        const effectiveStatus = status === "completed" || pct >= 100 ? "completed" : status;
        if (effectiveStatus !== "not_started" || pct > 0) setResumeInfo({ pct, chapterIndex: chIdx, status: effectiveStatus });
      } catch (e) {
        console.error("Failed to load course progress", e);
      } finally {
        setProgressKnown(true);
      }
    })();

    const chaptersSummary = (course.content_json || [])
      .map((ch) => `Chapitre: ${ch.title || ""}\n${(ch.blocks || []).map((b) => b.content || b.text || "").join(" ")}`)
      .join("\n")
      .slice(0, 2000);
    setPageContext({
      page: "cours_detail",
      courseTitle: course.title,
      courseSubject: course.subject ?? undefined,
      courseLevel: course.level ?? undefined,
      courseContent: chaptersSummary,
    });
    return () => clearContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course]);

  // Load KaTeX for Math rendering on the landing page
  // Formules rendues en place, sans masquer la page (avant : opacité 0 puis 1,
  // la page « clignotait » à chaque mise à jour).
  useKatexIn(contentRef, [loading, course, started]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <AppLoader />
      </div>
    );
  }

  if (!course) {
    return (
      <StateScreen emblem="book" title="Cours introuvable" actions={[{ label: "Retour aux cours", href: "/child/cours" }]}>
        Ce cours n&apos;existe pas ou n&apos;est plus disponible.
      </StateScreen>
    );
  }

  if (started && !progressKnown) return <AppLoader />;

  if (started) {
    return (
      <FullscreenViewer isPreview={isPreview} onClose={() => setStarted(false)}>
        <CourseViewer
          embedded
          course={{ ...course, description: course.description ?? undefined, level: course.level ?? undefined }}
          reviewMode={resumeInfo?.status === "completed"}
          onBack={() => { if (!isPreview) setStarted(false); }}
          onChapterComplete={(chapterIndex) => {
            console.info(`Chapter ${chapterIndex} completed`);
          }}
        />
      </FullscreenViewer>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 pb-28 md:pb-8 max-w-4xl">
      <DetailBackButton isPreview={isPreview} />

      <div
        ref={contentRef}
        className={`bg-white rounded-[20px] shadow-lg border-2 ${difficultyBorderClass(course.difficulty_level)} overflow-hidden`}
      >
        <div className="relative h-64 md:h-80 bg-[var(--greek-blue)] overflow-hidden">
          {course.thumbnail_url ? (
            <img
              src={course.thumbnail_url}
              alt={course.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="absolute inset-0 opacity-10 pattern-grid-lg" />
              <Emblem3D kind="book" size={120} onDark className="-translate-y-8 md:-translate-y-10" />
            </div>
          )}
          <HeroCaption badge={course.subject || "Mathématiques"} title={course.title} />
        </div>

        <div className="p-8">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex-grow">
              <h2 className="text-2xl font-bold text-[var(--greek-blue)] mb-4 flex items-center gap-2">
                <Emblem3D kind="book" size={32} float={false} />
                À propos de ce cours
              </h2>
              <div className="prose max-w-none text-gray-600 leading-relaxed">
                <MathText text={course.description || "Aucune description disponible."} />
              </div>

              <div className="mt-8 p-6 bg-[var(--greek-cream)] rounded-xl border border-[rgba(197,161,72,0.25)]">
                <h3 className="text-lg font-bold text-[var(--greek-blue)] mb-2">
                  Objectifs pédagogiques
                </h3>
                <ul className="list-disc list-inside text-gray-600 space-y-2">
                  <li>Comprendre les concepts clés</li>
                  <li>S&apos;exercer avec des exemples pratiques</li>
                  <li>Valider ses connaissances avec un quiz</li>
                </ul>
              </div>
            </div>

            <div className="w-full md:w-80 flex-shrink-0">
              <div className="bg-[var(--greek-cream)] rounded-xl p-6 border border-[rgba(197,161,72,0.25)] sticky top-24">
                <h3 className="text-xl font-bold text-[var(--greek-blue)] mb-4 text-center">
                  {resumeInfo?.status === "completed" ? "Cours terminé" : resumeInfo ? "Reprendre le cours" : "Prêt à commencer ?"}
                </h3>

                {resumeInfo && resumeInfo.status !== "completed" && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Progression</span>
                      <span>{resumeInfo.pct}%</span>
                    </div>
                    <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-[rgba(197,161,72,0.25)]">
                      <div className="h-full bg-[var(--greek-gold)] rounded-full" style={{ width: `${resumeInfo.pct}%` }} />
                    </div>
                    <p className="text-xs text-gray-500 mt-2 text-center">
                      Chapitre {resumeInfo.chapterIndex + 1}
                    </p>
                  </div>
                )}

                {resumeInfo?.status === "completed" && (
                  <div className="mb-4 flex items-center justify-center gap-2 text-green-600 font-bold text-sm">
                    <CheckMark className="w-5 h-5" /> 100% complété
                  </div>
                )}

                <GlassButton
                  onClick={() => setStarted(true)}
                  variant="navy" fullWidth className="mb-4 text-lg"
                >
                  <Play className="w-6 h-6 fill-current" />
                  {resumeInfo?.status === "completed" ? "Revoir le cours" : resumeInfo ? "Reprendre" : "Démarrer la leçon"}
                </GlassButton>

                <div className="space-y-4 text-sm text-gray-600">
                  {!!course?.estimated_time && (
                    <div className="flex items-center justify-between border-b border-[rgba(197,161,72,0.25)] pb-2">
                      <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4" /> Durée estimée
                      </span>
                      <span className="font-bold">{course.estimated_time} min</span>
                    </div>
                  )}
                  {!!course?.difficulty_level && (
                    <div className="flex items-center justify-between border-b border-[rgba(197,161,72,0.25)] pb-2">
                      <span className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4" /> Difficulté
                      </span>
                      <DifficultyBadge level={course.difficulty_level} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
