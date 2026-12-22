"use client";
/* eslint-disable @next/next/no-img-element -- images à adresse libre ou data: saisies par l'admin (miniatures, aperçus, énoncés) : next/image ne peut pas les optimiser */

import { useState, useEffect } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { useDragAutoScroll } from "@/lib/useDragAutoScroll";
import AISectionEditModal from "./AISectionEditModal";
import AIAddContentModal from "./AIAddContentModal";
import LessonContentEditor from "./LessonContentEditor";
import type { CodeLanguage } from "@/lib/codeLanguages";
import CodeModeSwitch from "./CodeModeSwitch";
import SingleBlockEditor from "./SingleBlockEditor";
import { deriveLegacyFields } from "@/lib/lessonBlocks";
import { Plus, Trash2, GripVertical, ChevronUp, ChevronDown, ChevronRight, FileText, Video, Sparkles, Upload, XCircle } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { errMessage } from "@/lib/safeError";

export interface Exercise {
  id: string;
  question: string;
  type: "short_answer";
  answer: string;
  hint?: string;
  explanation?: string;
  /** Mini-exercice de code (éditeur + exécution). Absent : reconnu automatiquement d'après l'énoncé. */
  code?: boolean;
  /** Langage de cet éditeur (voir codeLanguages.ts). Absent : deviné. */
  language?: CodeLanguage;
}

export interface Lesson {
  id: string;
  title: string;
  type: "text" | "video" | "video_file" | "pdf" | "table" | "graph" | "image" | "exercise" | "quiz";
  content: string; // HTML/Markdown or URL
  image_url?: string; // optional illustration for text lessons
  duration?: number; // minutes
  exercises?: Exercise[];
  blocks?: import("@/lib/lessonBlocks").LessonBlock[]; // ordered content blocks (text lessons)
}

export interface Chapter {
  id: string;
  title: string;
  lessons: Lesson[];
}

interface CourseBuilderProps {
  initialContent: Chapter[];
  onChange: (content: Chapter[]) => void;
  level?: string;
}

export default function CourseBuilder({ initialContent, onChange, level }: CourseBuilderProps) {
  const confirm = useConfirm();
  // Normalise : un chapitre a toujours un tableau "lessons" (un chapitre vide
  // ou généré sans leçons pouvait avoir lessons === undefined → crash).
  const [chapters, setChapters] = useState<Chapter[]>(
    (initialContent || []).map((c) => ({ ...c, lessons: c.lessons || [] }))
  );
  const [isAiAddModalOpen, setIsAiAddModalOpen] = useState(false);
  // Cible d'une édition IA ciblée (une leçon ou un chapitre précis)
  const [aiEditTarget, setAiEditTarget] = useState<
    | { scope: "chapter"; chapterId: string }
    | { scope: "lesson"; chapterId: string; lessonId: string }
    | null
  >(null);
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(new Set());
  const [uploadingLesson, setUploadingLesson] = useState<string | null>(null);
  const [draggedChapter, setDraggedChapter] = useState<number | null>(null);
  useDragAutoScroll(draggedChapter !== null);

  const reorder = <T,>(arr: T[], from: number, to: number): T[] => {
    const copy = [...arr];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    return copy;
  };

  const moveChapter = (from: number, to: number) => {
    if (from === to || to < 0 || to >= chapters.length) return;
    setChapters(reorder(chapters, from, to));
  };

  const moveLesson = (chapterId: string, from: number, to: number) => {
    setChapters(chapters.map(c => {
      if (c.id !== chapterId) return c;
      if (from === to || to < 0 || to >= c.lessons.length) return c;
      return { ...c, lessons: reorder(c.lessons, from, to) };
    }));
  };

  // Déplace une leçon vers un autre chapitre (ajoutée à la fin de la cible).
  const moveLessonToChapter = (fromChapterId: string, lessonId: string, toChapterId: string) => {
    if (fromChapterId === toChapterId) return;
    setChapters(prev => {
      const lesson = prev.find(c => c.id === fromChapterId)?.lessons.find(l => l.id === lessonId);
      if (!lesson) return prev;
      return prev.map(c => {
        if (c.id === fromChapterId) return { ...c, lessons: c.lessons.filter(l => l.id !== lessonId) };
        if (c.id === toChapterId) return { ...c, lessons: [...c.lessons, lesson] };
        return c;
      });
    });
    // On déplie le chapitre cible pour que la leçon déplacée reste visible.
    setExpandedChapters(prev => new Set(prev).add(toChapterId));
  };

  // Insère un élément dans un tableau selon une position ("start" | "end" | id existant).
  const insertAt = <T extends { id: string }>(arr: T[], item: T, position: string): T[] => {
    const copy = [...arr];
    if (position === "start") copy.unshift(item);
    else if (position === "end") copy.push(item);
    else {
      const i = copy.findIndex(x => x.id === position);
      if (i >= 0) copy.splice(i + 1, 0, item);
      else copy.push(item);
    }
    return copy;
  };

  const addChapterFromAI = (chapter: Chapter, position: string) => {
    setChapters(prev => insertAt(prev, chapter, position));
    setExpandedChapters(prev => new Set(prev).add(chapter.id));
  };

  const addLessonFromAI = (lesson: Lesson, chapterId: string, position: string) => {
    setChapters(prev => prev.map(c =>
      c.id === chapterId ? { ...c, lessons: insertAt(c.lessons, lesson, position) } : c
    ));
    setExpandedChapters(prev => new Set(prev).add(chapterId));
  };

  const handleLessonFileUpload = async (
    chapterId: string,
    lessonId: string,
    e: React.ChangeEvent<HTMLInputElement>,
    folder: string,
    field: "content" | "image_url" = "content"
  ) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploadingLesson(lessonId);
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);
    try {
      const response = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed");
      updateLesson(chapterId, lessonId, { [field]: result.url });
    } catch (err: unknown) {
      alert("Erreur upload: " + errMessage(err));
    } finally {
      setUploadingLesson(null);
    }
  };

  const handleBlockImageUpload = async (
    chapterId: string,
    lessonId: string,
    blockId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploadingLesson(blockId);
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "uploads/course_images");
    try {
      const response = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed");
      const lesson = chapters.find((c) => c.id === chapterId)?.lessons.find((l) => l.id === lessonId);
      const newBlocks = (lesson?.blocks || []).map((b) =>
        b.id === blockId ? { ...b, image_url: result.url } : b
      );
      updateLesson(chapterId, lessonId, {
        blocks: newBlocks,
        ...deriveLegacyFields(newBlocks),
      });
    } catch (err: unknown) {
      alert("Erreur upload: " + errMessage(err));
    } finally {
      setUploadingLesson(null);
    }
  };

  // Update parent when local state changes
  useEffect(() => {
    onChange(chapters);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- onChange change d'identité à chaque rendu du parent : l'inclure relancerait l'effet en boucle
  }, [chapters]);

  const addChapter = () => {
    const newChapter: Chapter = {
      id: crypto.randomUUID(),
      title: "Nouveau chapitre",
      lessons: [],
    };
    setChapters([...chapters, newChapter]);
    setExpandedChapters(new Set([...expandedChapters, newChapter.id]));
  };

  const updateChapter = (id: string, updates: Partial<Chapter>) => {
    setChapters(chapters.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const removeChapter = async (id: string) => {
    if (await confirm("Supprimer ce chapitre et tout son contenu ?")) {
      setChapters(chapters.filter(c => c.id !== id));
    }
  };

  const toggleChapter = (id: string) => {
    const newExpanded = new Set(expandedChapters);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedChapters(newExpanded);
  };

  const addLesson = (chapterId: string) => {
    const newLesson: Lesson = {
      id: crypto.randomUUID(),
      title: "Nouvelle Leçon",
      type: "text",
      content: "",
      duration: 5,
    };
    setChapters(chapters.map(c => {
      if (c.id === chapterId) {
        return { ...c, lessons: [...c.lessons, newLesson] };
      }
      return c;
    }));
  };

  const updateLesson = (chapterId: string, lessonId: string, updates: Partial<Lesson>) => {
    setChapters(prev => prev.map(c => {
      if (c.id === chapterId) {
        return {
          ...c,
          lessons: c.lessons.map(l => l.id === lessonId ? { ...l, ...updates } : l)
        };
      }
      return c;
    }));
  };

  const addExercise = (chapterId: string, lessonId: string) => {
    const newExercise: Exercise = {
      id: crypto.randomUUID(),
      question: "",
      type: "short_answer",
      answer: "",
      hint: "",
    };
    setChapters(chapters.map(c => {
      if (c.id !== chapterId) return c;
      return {
        ...c,
        lessons: c.lessons.map(l => l.id === lessonId
          ? { ...l, exercises: [...(l.exercises || []), newExercise] }
          : l)
      };
    }));
  };

  const updateExercise = (chapterId: string, lessonId: string, exerciseId: string, updates: Partial<Exercise>) => {
    setChapters(chapters.map(c => {
      if (c.id !== chapterId) return c;
      return {
        ...c,
        lessons: c.lessons.map(l => l.id === lessonId
          ? { ...l, exercises: (l.exercises || []).map(ex => ex.id === exerciseId ? { ...ex, ...updates } : ex) }
          : l)
      };
    }));
  };

  const removeExercise = async (chapterId: string, lessonId: string, exerciseId: string) => {
    if (await confirm("Supprimer ce mini-exercice ?")) {
      setChapters(chapters.map(c => {
        if (c.id !== chapterId) return c;
        return {
          ...c,
          lessons: c.lessons.map(l => l.id === lessonId
            ? { ...l, exercises: (l.exercises || []).filter(ex => ex.id !== exerciseId) }
            : l)
        };
      }));
    }
  };

  const removeLesson = async (chapterId: string, lessonId: string) => {
    if (await confirm("Supprimer cette leçon ?")) {
      setChapters(chapters.map(c => {
        if (c.id === chapterId) {
          return { ...c, lessons: c.lessons.filter(l => l.id !== lessonId) };
        }
        return c;
      }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-gray-800">Contenu du Cours</h3>
        <div className="flex items-center gap-2">
          <GlassButton size="sm" variant="navy" onClick={() => setIsAiAddModalOpen(true)}>
            <Sparkles size={16} />
            Ajouter avec l&apos;IA
          </GlassButton>
          <GlassButton size="sm" variant="navy" onClick={addChapter}>
            <Plus size={16} />
            Ajouter un chapitre
          </GlassButton>
        </div>
      </div>

      {isAiAddModalOpen && (
        <AIAddContentModal
          level={level}
          chapters={chapters}
          onAddChapter={addChapterFromAI}
          onAddLesson={addLessonFromAI}
          onClose={() => setIsAiAddModalOpen(false)}
        />
      )}

      {aiEditTarget?.scope === "chapter" && (() => {
        const chapter = chapters.find((c) => c.id === aiEditTarget.chapterId);
        if (!chapter) return null;
        return (
          <AISectionEditModal
            scope="chapter"
            level={level}
            section={chapter}
            onApply={(updated) => updateChapter(chapter.id, updated)}
            onClose={() => setAiEditTarget(null)}
          />
        );
      })()}

      {aiEditTarget?.scope === "lesson" && (() => {
        const chapter = chapters.find((c) => c.id === aiEditTarget.chapterId);
        const lesson = chapter?.lessons.find((l) => l.id === aiEditTarget.lessonId);
        if (!chapter || !lesson) return null;
        return (
          <AISectionEditModal
            scope="lesson"
            level={level}
            section={lesson}
            onApply={(updated) => updateLesson(chapter.id, lesson.id, updated)}
            onClose={() => setAiEditTarget(null)}
          />
        );
      })()}

      {chapters.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-[rgba(197,161,72,0.25)] rounded-xl bg-gray-50">
          <p className="text-gray-500 mb-2">Le cours est vide</p>
          <GlassButton size="sm" variant="navy" onClick={addChapter}>
            Commencer par ajouter un chapitre
          </GlassButton>
        </div>
      ) : (
        <div className="space-y-4">
          {chapters.map((chapter, index) => (
            <div
              key={chapter.id}
              draggable
              onDragStart={() => setDraggedChapter(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (draggedChapter !== null) moveChapter(draggedChapter, index);
                setDraggedChapter(null);
              }}
              onDragEnd={() => setDraggedChapter(null)}
              className={`border border-[rgba(197,161,72,0.25)] rounded-xl bg-white overflow-hidden shadow-sm transition-opacity ${draggedChapter === index ? "opacity-40" : ""}`}
            >
              {/* Chapter Header */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 border-b border-[rgba(197,161,72,0.25)]">
                <div className="cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500" title="Glisser pour réordonner">
                  <GripVertical size={20} />
                </div>
                <GlassIconButton
                  icon={expandedChapters.has(chapter.id) ? ChevronDown : ChevronRight}
                  onClick={() => toggleChapter(chapter.id)}
                  color="navy"
                  size="sm"
                  aria-label={expandedChapters.has(chapter.id) ? "Replier le chapitre" : "Déplier le chapitre"}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-400">
                      Chapitre {index + 1}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={chapter.title}
                    onChange={(e) => updateChapter(chapter.id, { title: e.target.value })}
                    className="w-full bg-transparent font-bold text-gray-800 focus:outline-none focus:ring-0 border-none p-0 text-lg placeholder-gray-400"
                    placeholder="Titre du chapitre"
                  />
                </div>
                <GlassButton
                  size="sm"
                  variant="ghost"
                  onClick={() => setAiEditTarget({ scope: "chapter", chapterId: chapter.id })}
                  className="!px-2.5"
                >
                  <Sparkles size={14} />
                  <span className="hidden sm:inline">IA</span>
                </GlassButton>
                <GlassIconButton
                  icon={Trash2}
                  onClick={() => removeChapter(chapter.id)}
                  color="red"
                  size="sm"
                  aria-label="Supprimer le chapitre"
                />
              </div>

              {/* Lessons List */}
              {expandedChapters.has(chapter.id) && (
                <div className="p-4 space-y-4 bg-white">
                  {(chapter.lessons || []).map((lesson, lIndex) => (
                    <div
                      key={lesson.id}
                      className="flex flex-col sm:flex-row gap-3 p-4 border border-[rgba(197,161,72,0.25)] rounded-lg hover:border-blue-100 transition-colors group"
                    >
                      <div className="hidden sm:flex flex-col mt-2 flex-shrink-0">
                        <GlassIconButton
                          icon={ChevronUp}
                          onClick={() => moveLesson(chapter.id, lIndex, lIndex - 1)}
                          disabled={lIndex === 0}
                          color="navy"
                          size="sm"
                          aria-label="Monter la leçon"
                        />
                        <GlassIconButton
                          icon={ChevronDown}
                          onClick={() => moveLesson(chapter.id, lIndex, lIndex + 1)}
                          disabled={lIndex === (chapter.lessons || []).length - 1}
                          color="navy"
                          size="sm"
                          aria-label="Descendre la leçon"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <input
                              type="text"
                              value={lesson.title}
                              onChange={(e) => updateLesson(chapter.id, lesson.id, { title: e.target.value })}
                              className="w-full font-semibold text-gray-800 focus:outline-none focus:border-b border-[rgba(197,161,72,0.25)] pb-1 mb-2"
                              placeholder="Titre de la leçon"
                            />

                            <div className="flex flex-wrap gap-3">
                              <select
                                value={lesson.type}
                                onChange={(e) => updateLesson(chapter.id, lesson.id, { type: e.target.value as Lesson["type"] })}
                                className="text-sm border border-[rgba(197,161,72,0.25)] rounded-lg text-gray-600 focus:ring-blue-500 focus:border-blue-500 px-2 py-1.5"
                              >
                                <option value="text">Texte / Article</option>
                                <option value="video">Vidéo (lien)</option>
                                <option value="video_file">Vidéo (fichier mp4)</option>
                                <option value="pdf">Document PDF</option>
                                <option value="table">Tableau</option>
                                <option value="graph">Graphique</option>
                                <option value="image">Image</option>
                                <option value="exercise">Mini-exercices</option>
                                <option value="quiz">Quiz</option>
                              </select>

                              <div className="flex items-center gap-2 text-sm text-gray-500">
                                <span className="text-xs whitespace-nowrap">Durée (min)</span>
                                <input
                                  type="number"
                                  value={lesson.duration || 0}
                                  onChange={(e) => updateLesson(chapter.id, lesson.id, { duration: parseInt(e.target.value) })}
                                  className="w-16 border border-[rgba(197,161,72,0.25)] rounded-lg text-sm px-2 py-1.5"
                                  min="0"
                                />
                              </div>

                              {chapters.length > 1 && (
                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                  <span className="text-xs whitespace-nowrap">Chapitre</span>
                                  <select
                                    value={chapter.id}
                                    onChange={(e) => moveLessonToChapter(chapter.id, lesson.id, e.target.value)}
                                    className="text-sm border border-[rgba(197,161,72,0.25)] rounded-lg text-gray-600 focus:ring-blue-500 focus:border-blue-500 px-2 py-1.5 max-w-[180px]"
                                    title="Déplacer cette leçon vers un autre chapitre"
                                  >
                                    {chapters.map((c, i) => (
                                      <option key={c.id} value={c.id}>
                                        {`Ch. ${i + 1}${c.title ? ` : ${c.title}` : ""}`}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            <GlassButton
                              size="sm"
                              variant="ghost"
                              onClick={() => setAiEditTarget({ scope: "lesson", chapterId: chapter.id, lessonId: lesson.id })}
                              className="!px-2.5"
                            >
                              <Sparkles size={14} />
                              <span className="hidden sm:inline">IA</span>
                            </GlassButton>
                            <GlassIconButton
                              icon={Trash2}
                              onClick={() => removeLesson(chapter.id, lesson.id)}
                              color="red"
                              size="sm"
                              aria-label="Supprimer la leçon"
                              className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                            />
                          </div>
                        </div>

                        {/* Content Editor based on Type */}
                        <div className="bg-gray-50 p-3 rounded-lg space-y-3">
                          {lesson.type === "text" && (
                            <LessonContentEditor
                              lesson={lesson}
                              onUpdate={(updates) => updateLesson(chapter.id, lesson.id, updates)}
                              uploadingLesson={uploadingLesson}
                              onImageUpload={(e, blockId) => handleBlockImageUpload(chapter.id, lesson.id, blockId, e)}
                            />
                          )}

                          {lesson.type === "video" && (
                            <div className="flex items-center gap-3">
                              <Video size={20} className="text-gray-400 flex-shrink-0" />
                              <input
                                type="url"
                                value={lesson.content}
                                onChange={(e) => updateLesson(chapter.id, lesson.id, { content: e.target.value })}
                                className="flex-1 min-w-0 border border-[rgba(197,161,72,0.25)] rounded-lg text-sm px-3 py-2"
                                placeholder="URL de la vidéo (Youtube, Vimeo...)"
                              />
                            </div>
                          )}

                          {lesson.type === "video_file" && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-3">
                                <Video size={20} className="text-gray-400 flex-shrink-0" />
                                <input
                                  type="url"
                                  value={lesson.content}
                                  onChange={(e) => updateLesson(chapter.id, lesson.id, { content: e.target.value })}
                                  className="flex-1 min-w-0 border border-[rgba(197,161,72,0.25)] rounded-lg text-sm px-3 py-2"
                                  placeholder="URL du fichier vidéo (.mp4)..."
                                />
                              </div>
                              <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-dashed border-[rgba(197,161,72,0.4)] rounded-lg text-xs text-gray-500 hover:text-blue-600 hover:border-blue-300 transition-colors">
                                <Upload size={14} />
                                {uploadingLesson === lesson.id ? "Upload..." : "Téléverser une vidéo mp4"}
                                <input
                                  type="file"
                                  accept="video/mp4,video/*"
                                  className="hidden"
                                  disabled={uploadingLesson === lesson.id}
                                  onChange={(e) => handleLessonFileUpload(chapter.id, lesson.id, e, "uploads/lesson_videos")}
                                />
                              </label>
                              {lesson.content && (
                                <video src={lesson.content} controls className="w-full max-w-md rounded-lg border border-[rgba(197,161,72,0.25)]" />
                              )}
                            </div>
                          )}

                          {lesson.type === "pdf" && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-3">
                                <FileText size={20} className="text-gray-400 flex-shrink-0" />
                                <input
                                  type="url"
                                  value={lesson.content}
                                  onChange={(e) => updateLesson(chapter.id, lesson.id, { content: e.target.value })}
                                  className="flex-1 min-w-0 border border-[rgba(197,161,72,0.25)] rounded-lg text-sm px-3 py-2"
                                  placeholder="URL du fichier PDF..."
                                />
                              </div>
                              <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-dashed border-[rgba(197,161,72,0.4)] rounded-lg text-xs text-gray-500 hover:text-blue-600 hover:border-blue-300 transition-colors">
                                <Upload size={14} />
                                {uploadingLesson === lesson.id ? "Upload..." : "Téléverser un PDF"}
                                <input
                                  type="file"
                                  accept="application/pdf"
                                  className="hidden"
                                  disabled={uploadingLesson === lesson.id}
                                  onChange={(e) => handleLessonFileUpload(chapter.id, lesson.id, e, "uploads/lesson_pdfs")}
                                />
                              </label>
                            </div>
                          )}

                          {(lesson.type === "table" || lesson.type === "graph") && (
                            <SingleBlockEditor
                              type={lesson.type}
                              content={lesson.content}
                              onChange={(html) => updateLesson(chapter.id, lesson.id, { content: html })}
                            />
                          )}

                          {lesson.type === "image" && (
                            <div>
                              {lesson.image_url ? (
                                <div className="relative w-full max-w-xs">
                                  <img
                                    src={lesson.image_url}
                                    alt="Illustration"
                                    className="w-full h-32 object-cover rounded-lg border border-[rgba(197,161,72,0.25)]"
                                  />
                                  <GlassIconButton
                                    icon={XCircle}
                                    onClick={() => updateLesson(chapter.id, lesson.id, { image_url: "" })}
                                    color="red"
                                    size="sm"
                                    aria-label="Retirer l'image"
                                    className="absolute top-1.5 right-1.5"
                                  />
                                </div>
                              ) : (
                                <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-dashed border-[rgba(197,161,72,0.4)] rounded-lg text-xs text-gray-500 hover:text-blue-600 hover:border-blue-300 transition-colors">
                                  <Upload size={14} />
                                  {uploadingLesson === lesson.id ? "Upload..." : "Ajouter une image"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={uploadingLesson === lesson.id}
                                    onChange={(e) => handleLessonFileUpload(chapter.id, lesson.id, e, "uploads/course_images", "image_url")}
                                  />
                                </label>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Mini-exercises / Quiz questions for this lesson */}
                        {(lesson.type === "exercise" || lesson.type === "quiz") && (
                        <div className="bg-amber-50/50 border border-[rgba(197,161,72,0.25)] p-3 rounded-lg space-y-3">
                          <span className="text-xs font-bold text-gray-500">
                            {lesson.type === "quiz" ? "Questions du quiz" : "Mini-exercices"} ({(lesson.exercises || []).length})
                          </span>
                          {(lesson.exercises || []).map((ex, exIndex) => (
                            <div key={ex.id} className="bg-white border border-[rgba(197,161,72,0.25)] rounded-lg p-3 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-bold text-gray-400 mt-2">#{exIndex + 1}</span>
                                <textarea
                                  value={ex.question}
                                  onChange={(e) => updateExercise(chapter.id, lesson.id, ex.id, { question: e.target.value })}
                                  className="flex-1 min-h-[50px] p-2 border border-[rgba(197,161,72,0.25)] rounded-lg text-sm resize-y"
                                  placeholder="Énoncé de la question..."
                                />
                                <GlassIconButton
                                  icon={Trash2}
                                  onClick={() => removeExercise(chapter.id, lesson.id, ex.id)}
                                  color="red"
                                  size="sm"
                                  aria-label="Supprimer le mini-exercice"
                                  className="flex-shrink-0 mt-1"
                                />
                              </div>
                              <input
                                type="text"
                                value={ex.answer}
                                onChange={(e) => updateExercise(chapter.id, lesson.id, ex.id, { answer: e.target.value })}
                                className="w-full p-2 border border-[rgba(197,161,72,0.25)] rounded-lg text-sm"
                                placeholder="Réponse attendue (utilisée pour la correction par l'IA)"
                              />
                              <input
                                type="text"
                                value={ex.hint || ""}
                                onChange={(e) => updateExercise(chapter.id, lesson.id, ex.id, { hint: e.target.value })}
                                className="w-full p-2 border border-[rgba(197,161,72,0.25)] rounded-lg text-sm"
                                placeholder="Indice (optionnel)"
                              />
                              <CodeModeSwitch exercise={ex} onChange={(patch) => updateExercise(chapter.id, lesson.id, ex.id, patch)} />
                            </div>
                          ))}
                          <GlassButton
                            size="sm"
                            variant="outline"
                            fullWidth
                            onClick={() => addExercise(chapter.id, lesson.id)}
                          >
                            <Plus size={14} />
                            Ajouter un mini-exercice
                          </GlassButton>
                        </div>
                        )}
                      </div>
                    </div>
                  ))}

                  <GlassButton
                    size="sm"
                    variant="outline"
                    fullWidth
                    onClick={() => addLesson(chapter.id)}
                  >
                    <Plus size={16} />
                    Ajouter une leçon
                  </GlassButton>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
