import { redirect } from "next/navigation";
import { getContentAccess } from "@/lib/access/content";
import { limitLessons } from "@/lib/access/lessons";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { loadCourseProgress } from "@/lib/courseProgress";
import { childMayOpen } from "@/lib/levelAccess";
import CourseDetailClient, { type CourseDetail } from "@/components/child/CourseDetailClient";
import type { SavedProgress } from "@/components/viewers/CourseViewer";

export default async function CourseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pid?: string }>;
}) {
  const { id: courseId } = await params;

  // Mode preview (ouvert depuis l'admin, contenu pas encore enregistré) —
  // transmis via une ligne content_previews temporaire, jamais via
  // localStorage. Réservé aux admins connectés (la ligne elle-même est déjà
  // scopée à l'admin qui l'a créée, mais on revérifie le rôle ici aussi).
  if (courseId === "preview") {
    const { pid } = await searchParams;
    const admin = await getServerUser();
    if (!admin || admin.role !== "admin") redirect("/auth/connexion");
    if (!pid) return <CourseDetailClient courseId={courseId} initialCourse={null} />;

    const { data: preview } = await supabaseAdmin
      .from("content_previews")
      .select("payload")
      .eq("id", pid)
      .eq("admin_id", admin.id)
      .eq("type", "course")
      .maybeSingle();

    return <CourseDetailClient courseId={courseId} initialCourse={(preview?.payload as CourseDetail | null) || null} />;
  }

  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");

  // Lus ensemble ; rien n'est envoyé au navigateur avant les contrôles plus bas.
  const [{ data: courseData, error }, access, saved] = await Promise.all([
    supabaseAdmin
      .from("courses")
      .select("id, title, description, content_json, subject, level, thumbnail_url, status, folder_id, estimated_time, difficulty_level")
      .eq("id", courseId)
      .maybeSingle(),
    getContentAccess(authUser.authId),
    loadCourseProgress(authUser.id, courseId).catch(() => null),
  ]);

  // Un brouillon n'existe pas pour un élève : le catalogue ne le montre pas, et l'adresse directe non plus.
  if (courseData && authUser.role !== "admin" && courseData.status !== "published") redirect("/child/cours");
  // Deux contrôles : le niveau de l'élève (comme le catalogue) et la formule
  // (le contenu d'un cours ou d'une leçon fermés n'est jamais envoyé).
  if (courseData) {
    const levelOk = await childMayOpen(authUser, { kind: "course", id: courseId, level: courseData.level, folder_id: courseData.folder_id }, "course_folders");
    if (!levelOk) redirect("/child/cours");
    if (!access.canCourse(courseId)) redirect("/child/cours?verrou=1");
  }
  const course = error || !courseData ? null : { ...courseData, content_json: limitLessons(courseData.content_json, access.rules.lessons_per_course) };

  return <CourseDetailClient courseId={courseId} initialCourse={course as CourseDetail | null} initialProgress={saved as SavedProgress | null} />;
}
