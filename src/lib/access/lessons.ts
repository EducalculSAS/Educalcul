/** Leçons ouvertes d'un cours : au-delà, seuls les titres partent au navigateur. */

interface LessonLike { id?: unknown; title?: unknown; type?: unknown }
interface ChapterLike { id?: unknown; title?: unknown; lessons?: LessonLike[] | null }

export function limitLessons<C extends ChapterLike>(chapters: C[] | null | undefined, max: number): C[] {
  const list = Array.isArray(chapters) ? chapters : [];
  if (max < 0) return list;
  let seen = 0;
  return list.map((chapter) => {
    let cut = false;
    const lessons = (chapter.lessons ?? []).map((lesson) => {
      if (seen++ < max) return lesson;
      cut = true;
      return { id: lesson.id, title: lesson.title, type: lesson.type, content: "", locked: true };
    });
    // Un chapitre amputé ne garde aucun autre champ : d'anciens contenus y rangeaient du texte (`blocks`).
    return (cut ? { id: chapter.id, title: chapter.title, lessons } : chapter) as C;
  });
}

export const isPartialCourse = (lessonCount: number, max: number) => max >= 0 && lessonCount > max;
