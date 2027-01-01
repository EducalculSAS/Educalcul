import { NextResponse, after } from "next/server";
import type { Page } from "@/components/admin/ExerciseBuilder";
import type { Question } from "@/components/admin/QuizBuilder";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { blockMaxPoints } from "@/lib/exerciseScoring";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser, canActOnAuthId } from "@/lib/apiAuth";
import { passThreshold } from "@/lib/scorePercent";
import { afterActivity } from "@/lib/parentAlerts";
import { serverScore, clearGrades } from "@/lib/gradedAnswers";
import { getContentAccess } from "@/lib/access/content";
import { isPartialCourse } from "@/lib/access/lessons";
import { attemptDetail } from "@/lib/reviewProgress";
import { attemptEntry, attemptNotice, isNoted, isRecovered } from "@/lib/attemptNote";
import { findSimilar, finishVariant, recoverFailed } from "@/lib/recoveryStore";
import { countedAttempts, parseVariantId } from "@/lib/variants";


type History = Parameters<typeof attemptNotice>[0];

// GET: Fetch all activities for the current user
export async function GET(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const authId = searchParams.get("userId"); // This is the auth.uid (UUID)

    if (!authId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }
    // Self, the child's parent, or admin only.
    if (!(await canActOnAuthId(me, authId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Must find the internal BIGINT ID to filter correctly if needed
    const { data: userRecord } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("auth_id", authId)
      .maybeSingle();

    if (!userRecord) {
      return NextResponse.json({ exercises: [], quizzes: [], courses: [] });
    }

    const internalId = userRecord.id;

    // These three history queries are independent (filtered only by
    // internalId), so run them in parallel instead of one after the other.
    const [
      { data: exercises, error: exError },
      { data: quizzes, error: qzError },
      { data: courses, error: coError },
    ] = await Promise.all([
      supabaseAdmin
        .from("user_exercise_attempts")
        .select("*, exercises(title)")
        .eq("user_id", internalId)
        .order("completed_at", { ascending: false })
        .limit(200),
      supabaseAdmin
        .from("user_quiz_attempts")
        .select("*, quizzes(title)")
        .eq("user_id", internalId)
        .order("completed_at", { ascending: false })
        .limit(200),
      supabaseAdmin
        .from("user_course_progress")
        .select("*, courses(title)")
        .eq("user_id", internalId)
        .order("completed_at", { ascending: false })
        .limit(200),
    ]);

    if (exError || qzError || coError) {
      throw exError || qzError || coError;
    }

    return NextResponse.json({
      exercises: exercises || [],
      quizzes: quizzes || [],
      courses: courses || [],
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

// POST: Save a new activity
export async function POST(req: Request) {
  try {
    // ✓ SÉCURITÉ : exiger une session valide et empêcher l'écriture de la
    // progression d'un autre utilisateur (IDOR). Cette route n'est PAS couverte
    // par le middleware (/api/child/*), elle doit donc s'authentifier elle-même.
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { type, userId, itemId, score, totalPoints, timeSpent, chapterIndex, status, scorePercent, lessonsCompleted, lessonCount, lastLessonId, lastChapterIndex, lastLessonIndex, lessonState, detail, recover } = body;
    let courseStatus = status;

    if (!type || !userId || !itemId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!(await canActOnAuthId(me, userId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Formule gratuite : un cours verrouillé ne s'ouvre pas, il ne se marque donc pas non plus.
    const access = type === "course" && me.role === "child" ? await getContentAccess(me.authId) : null;
    if (access && !access.canCourse(itemId)) {
      return NextResponse.json({ error: "Ce contenu est réservé aux plans payants." }, { status: 403 });
    }

    // 1. Resolve Auth UUID to internal BIGINT ID
    const { data: userData, error: userError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("auth_id", userId)
      .maybeSingle();

    if (userError || !userData) {
      throw new Error(userError?.message || "User record not found to associate activity.");
    }

    const internalId = userData.id;

    // Variante de rattrapage (« 12~v ») : rien avant la fin, et seulement pour l'élève qui joue lui-même.
    const variantOf = type === "exercise" || type === "quiz" ? parseVariantId(itemId) : null;
    if (variantOf?.variant) {
      if (status !== "completed" || me.role !== "child" || me.id !== internalId) return NextResponse.json({ success: true });
      const kind = type as "exercise" | "quiz";
      const done = await finishVariant(internalId, kind, variantOf.id);
      if (!done) return NextResponse.json({ error: "Ce rattrapage n'est plus disponible." }, { status: 409 });
      after(() => afterActivity(internalId).catch((e) => console.error("[afterActivity]", e instanceof Error ? e.message : e)));
      const recovery = done.attempt && !done.passed ? await findSimilar({ id: internalId, authId: me.authId }, kind, variantOf.id) : undefined;
      return NextResponse.json({ success: true, attempt: done.attempt, notice: done.notice, recovery });
    }

    // Défense en profondeur : la note détaillée par bloc est déjà corrigée
    // côté serveur (voir /api/child/exercises|quizzes/[id]/grade), mais rien
    // n'empêche un client d'appeler cette route directement avec un score
    // inventé. On borne le score au maximum réel de l'exercice/quiz et on
    // recalcule le pourcentage / la réussite à partir de ce score borné —
    // le client ne peut donc jamais déclarer plus que 100%, ni "réussi" avec
    // un score qui n'atteint pas le seuil.
    let safeScore = Math.max(0, Number(score) || 0);
    let safeScorePercent: number | null = null;
    let safePassed: boolean | null = null;
    let exerciseMaxAttempts: number | null = null;
    let quizMaxAttempts: number | null = null;
    let manualGrading = false;
    let gradedFromServer = false;
    let recorded: History | null = null;
    let failedBefore = false;

    if ((type === "exercise" || type === "quiz") && status === "completed") {
      const table = type === "exercise" ? "exercises" : "quizzes";
      const { data: item } = await supabaseAdmin
        .from(table)
        .select(type === "exercise" ? "content_json, min_score_percent, max_attempts, grading_type, time_limit_minutes" : "content_json, min_score_percent, max_attempts, time_limit_minutes")
        .eq("id", itemId)
        .maybeSingle<{ content_json: unknown; min_score_percent: number | null; max_attempts?: number | null; grading_type?: string | null; time_limit_minutes?: number | null }>();
      if (type === "quiz") quizMaxAttempts = Number(item?.max_attempts) > 0 ? Number(item?.max_attempts) : null;
      if (type === "exercise") {
        exerciseMaxAttempts = Number(item?.max_attempts) > 0 ? Number(item?.max_attempts) : null;
        manualGrading = item?.grading_type === "manual";
      }

      const points = new Map<string, number>();
      let maxPoints = 0;
      if (type === "exercise" && Array.isArray(item?.content_json)) {
        (item.content_json as Page[]).forEach((p) =>
          (p.blocks || []).forEach((b) => {
            maxPoints += blockMaxPoints(b);
            if (b?.id) points.set(String(b.id), blockMaxPoints(b));
          })
        );
      } else if (type === "quiz" && Array.isArray(item?.content_json)) {
        (item.content_json as Question[]).forEach((q) => {
          maxPoints += q.points || 1;
          if (q?.id !== undefined) points.set(String(q.id), q.points || 1);
        });
      }
      let nothingGraded = false;

      // L'élève qui joue pour lui-même ne déclare plus sa note : elle vient des verdicts enregistrés par la correction.
      // (Parent et admin, qui peuvent agir pour un élève, gardent la note bornée du client.)
      const fromServer = me.role === "child" && me.id === internalId && !manualGrading && maxPoints > 0;
      if (fromServer) {
        // Temps limité : seuls les verdicts rendus pendant la tentative (début enregistré au premier envoi « en cours »,
        // plus 90 s de marge réseau) comptent ; une réponse corrigée après la fin du temps ne rapporte rien.
        let until: Date | undefined;
        const limitMin = Number(item?.time_limit_minutes) > 0 ? Number(item?.time_limit_minutes) : 0;
        if (limitMin > 0) {
          const { data: cur } = await supabaseAdmin
            .from(type === "exercise" ? "user_exercise_attempts" : "user_quiz_attempts")
            .select("attempt_started_at")
            .eq("user_id", internalId)
            .eq(type === "exercise" ? "exercise_id" : "quiz_id", itemId)
            .maybeSingle();
          if (cur?.attempt_started_at) until = new Date(new Date(cur.attempt_started_at).getTime() + limitMin * 60_000 + 90_000);
        }
        const graded = await serverScore(internalId, type, itemId, new Set(points.keys()), maxPoints, until);
        safeScore = graded.score;
        for (const id of graded.ungraded) maxPoints -= points.get(id) ?? 0;
        nothingGraded = graded.ungraded.length > 0 && maxPoints <= 0;
        gradedFromServer = true;
      }

      if (maxPoints > 0) {
        safeScore = Math.min(safeScore, maxPoints);
        safeScorePercent = Math.round((safeScore / maxPoints) * 100);
      } else {
        // Pas de barème connu (contenu vide/legacy) : on ne peut pas borner
        // le score, on se limite à borner le pourcentage déclaré.
        safeScorePercent = Math.min(100, Math.max(0, Math.round(Number(scorePercent) || 0)));
      }
      safePassed = safeScorePercent >= passThreshold(item?.min_score_percent);
      // Aucune question n'a pu être corrigée : ni note ni réussite.
      if (nothingGraded) {
        safeScorePercent = null;
        safePassed = false;
      }
      // Correction manuelle : ni note ni réussite tant que l'enseignant n'a pas corrigé (voir la revue des copies).
      if (manualGrading) {
        safeScore = 0;
        safeScorePercent = null;
        safePassed = null;
      }
    }

    // Début de la tentative chronométrée : posé au premier envoi « en cours », conservé si la page est rechargée,
    // repris à zéro si l'ancienne tentative a été abandonnée (plus de 30 minutes après la fin du temps).
    let attemptStartedAt: string | null = null;
    if (me.role === "child" && me.id === internalId && (type === "exercise" || type === "quiz") && status === "in_progress") {
      const { data: it } = await supabaseAdmin.from(type === "exercise" ? "exercises" : "quizzes").select("time_limit_minutes").eq("id", itemId).maybeSingle();
      const limitMin = Number(it?.time_limit_minutes) > 0 ? Number(it?.time_limit_minutes) : 0;
      if (limitMin > 0) {
        const { data: cur } = await supabaseAdmin
          .from(type === "exercise" ? "user_exercise_attempts" : "user_quiz_attempts")
          .select("attempt_started_at")
          .eq("user_id", internalId)
          .eq(type === "exercise" ? "exercise_id" : "quiz_id", itemId)
          .maybeSingle();
        const prev = cur?.attempt_started_at ? new Date(cur.attempt_started_at).getTime() : null;
        const stale = prev !== null && Date.now() - prev > limitMin * 60_000 + 30 * 60_000;
        attemptStartedAt = prev !== null && !stale ? cur!.attempt_started_at : new Date().toISOString();
      }
    }

    let result;
    const finalDetail = status === "completed" ? attemptDetail(detail) : null;
    // La copie montrée en correction : écrite ici avec la note, la route « progress » n'y touche plus ensuite.
    const finalProgress = (previous: unknown) =>
      finalDetail ? { progress_json: { ...(previous as object | null), ...finalDetail, score: safeScore } as never } : {};
    let previousProgress: unknown = null;
    // Entraînement après un essai noté : l'essai rejoint l'historique, la note enregistrée ne change pas.
    const training = (attempts_history: unknown[]) => ({ status: "completed", completed_at: new Date().toISOString(), attempts_history: attempts_history as never, attempt_started_at: null });
    // Un cours qui passe à « terminé » pour la première fois : le parent en est prévenu (voir parentAlerts).
    let courseCompletedTitle: string | null = null;
    // Relire un cours terminé enregistre la position sans changer sa date de fin.
    let completedSince: string | null = null;
    if (type === "course" && status !== "completed") {
      const { data: before } = await supabaseAdmin.from("user_course_progress").select("status, completed_at").eq("user_id", internalId).eq("course_id", itemId).maybeSingle();
      if (before?.status === "completed") {
        courseStatus = "completed";
        completedSince = before.completed_at;
      }
    }
    if (type === "course" && status === "completed") {
      const [{ data: before }, { data: course }] = await Promise.all([
        supabaseAdmin.from("user_course_progress").select("status, completed_at").eq("user_id", internalId).eq("course_id", itemId).maybeSingle(),
        supabaseAdmin.from("courses").select("title, lesson_count").eq("id", itemId).maybeSingle(),
      ]);
      if (before?.status === "completed") completedSince = before.completed_at;
      // Un cours dont des leçons sont fermées ne peut pas être terminé.
      else if (access && isPartialCourse(Number(course?.lesson_count) || 0, access.rules.lessons_per_course)) courseStatus = "in_progress";
      else courseCompletedTitle = course?.title || "Cours";
    }
    // Refaire ou relire : un envoi « en cours » n'efface ni la note ni la réussite déjà obtenues.
    let kept = false;
    if ((type === "exercise" || type === "quiz") && status !== "completed") {
      const { data: before } = await supabaseAdmin
        .from(type === "exercise" ? "user_exercise_attempts" : "user_quiz_attempts")
        .select("status, attempts_history")
        .eq("user_id", internalId)
        .eq(type === "exercise" ? "exercise_id" : "quiz_id", itemId)
        .maybeSingle();
      kept = before?.status === "completed" || ((before?.attempts_history as unknown[] | null)?.length ?? 0) > 0;
    }
    if (kept) {
      result = await supabaseAdmin
        .from(type === "exercise" ? "user_exercise_attempts" : "user_quiz_attempts")
        .update({ status: "in_progress", ...(attemptStartedAt ? { attempt_started_at: attemptStartedAt } : {}) })
        .eq("user_id", internalId)
        .eq(type === "exercise" ? "exercise_id" : "quiz_id", itemId);
    } else if (type === "exercise") {
      let noted = false;
      let attemptsHistory: unknown[] = [];
      if (status === "completed") {
        const { data: existing } = await supabaseAdmin
          .from("user_exercise_attempts")
          .select("attempts_history, progress_json, score_percent, passed")
          .eq("user_id", internalId)
          .eq("exercise_id", itemId)
          .maybeSingle();
        // La partie qui vient de se terminer est encore dans progress_json
        // (pas encore écrasée par cet upsert) — on capture son détail
        // question par question dans l'historique AVANT qu'il ne soit
        // remplacé, sinon cette tentative ne serait plus jamais consultable
        // en détail une fois la suivante jouée (seul un résumé de score
        // était gardé jusqu'ici, voir plan "revue admin des copies").
        // La limite d'essais de l'exercice est aussi tenue ici (pas seulement en masquant le bouton) : un essai de plus
        // que le maximum n'est jamais enregistré, même si le client est contourné.
        if (exerciseMaxAttempts && countedAttempts(existing?.attempts_history) >= exerciseMaxAttempts) {
          return NextResponse.json({ error: "Tentatives épuisées pour cet exercice.", code: "attempts_exhausted" }, { status: 409 });
        }
        const prevProgress = existing?.progress_json as { answers?: unknown; results?: unknown; revealed?: unknown; aiFeedback?: unknown } | undefined;
        noted = isNoted(existing);
        failedBefore = noted && existing?.passed === false;
        previousProgress = prevProgress;
        attemptsHistory = [...(existing?.attempts_history || []), attemptEntry(noted, {
          score: safeScore,
          total_points: totalPoints || 0,
          score_percent: safeScorePercent,
          passed: safePassed,
          ...(manualGrading ? { pending: true } : {}),
          completed_at: new Date().toISOString(),
          // Envoyé par le lecteur : progress_json peut ne pas être encore à jour à ce moment-là (repli).
          detail: finalDetail ?? (prevProgress ? {
            answers: prevProgress.answers || {},
            results: prevProgress.results || {},
            revealed: prevProgress.revealed || {},
            aiFeedback: prevProgress.aiFeedback || {},
          } : undefined),
        })];
      }
      result = noted
        ? await supabaseAdmin.from("user_exercise_attempts").update({ ...training(attemptsHistory), ...finalProgress(previousProgress) }).eq("user_id", internalId).eq("exercise_id", itemId)
        : await supabaseAdmin.from("user_exercise_attempts").upsert({
        user_id: internalId,
        exercise_id: itemId,
        score: safeScore,
        total_points: totalPoints || 0,
        status: status || 'in_progress',
        score_percent: safeScorePercent,
        passed: safePassed,
        completed_at: new Date().toISOString(),
        ...finalProgress(previousProgress),
        ...(status === "completed" ? { attempts_history: attemptsHistory, attempt_started_at: null } : {}),
        ...(attemptStartedAt ? { attempt_started_at: attemptStartedAt } : {}),
      }, { onConflict: 'user_id, exercise_id' });
      if (status === "completed") recorded = attemptsHistory as History;
    } else if (type === "quiz") {
      let noted = false;
      let attemptsHistory: unknown[] = [];
      if (status === "completed") {
        const { data: existing } = await supabaseAdmin
          .from("user_quiz_attempts")
          .select("attempts_history, progress_json, score_percent, passed")
          .eq("user_id", internalId)
          .eq("quiz_id", itemId)
          .maybeSingle();
        // Même règle que pour les exercices : un essai de plus que le maximum n'est jamais enregistré, même si le client est contourné.
        if (quizMaxAttempts && countedAttempts(existing?.attempts_history) >= quizMaxAttempts) {
          return NextResponse.json({ error: "Tentatives épuisées pour ce quiz.", code: "attempts_exhausted" }, { status: 409 });
        }
        const prevProgress = existing?.progress_json as { answers?: unknown; questionResults?: unknown; revealed?: unknown; questionFeedbacks?: unknown } | undefined;
        noted = isNoted(existing);
        failedBefore = noted && existing?.passed === false;
        previousProgress = prevProgress;
        attemptsHistory = [...(existing?.attempts_history || []), attemptEntry(noted, {
          score: safeScore,
          total_points: totalPoints || 0,
          score_percent: safeScorePercent,
          passed: safePassed,
          completed_at: new Date().toISOString(),
          detail: finalDetail ?? (prevProgress ? {
            answers: prevProgress.answers || {},
            questionResults: prevProgress.questionResults || {},
            revealed: prevProgress.revealed || {},
            questionFeedbacks: prevProgress.questionFeedbacks || {},
          } : undefined),
        })];
      }
      result = noted
        ? await supabaseAdmin.from("user_quiz_attempts").update({ ...training(attemptsHistory), ...finalProgress(previousProgress) }).eq("user_id", internalId).eq("quiz_id", itemId)
        : await supabaseAdmin.from("user_quiz_attempts").upsert({
        user_id: internalId,
        quiz_id: itemId,
        score: safeScore,
        total_points: totalPoints || 0,
        time_spent_seconds: timeSpent || 0,
        status: status || 'in_progress',
        score_percent: safeScorePercent,
        passed: safePassed,
        completed_at: new Date().toISOString(),
        ...finalProgress(previousProgress),
        ...(status === "completed" ? { attempts_history: attemptsHistory, attempt_started_at: null } : {}),
        ...(attemptStartedAt ? { attempt_started_at: attemptStartedAt } : {}),
      }, { onConflict: 'user_id, quiz_id' });
      if (status === "completed") recorded = attemptsHistory as History;
    } else if (type === "course") {
      result = await supabaseAdmin.from("user_course_progress").upsert({
        user_id: internalId,
        course_id: itemId,
        chapter_index: chapterIndex || 0,
        status: courseStatus || 'in_progress',
        progress_json: {
          lessonsCompleted: lessonsCompleted || [],
          lessonCount: lessonCount || 0,
          lastLessonId: lastLessonId ?? null,
          lastChapterIndex: lastChapterIndex ?? 0,
          lastLessonIndex: lastLessonIndex ?? 0,
          // Mini-exercices, checklists et étapes découvertes (taille bornée).
          ...(lessonState && typeof lessonState === "object" && JSON.stringify(lessonState).length < 60_000 ? { lessonState } : {}),
          timeSpent: timeSpent || 0,
        },
        completed_at: completedSince ?? new Date().toISOString()
      }, { onConflict: 'user_id, course_id' });
    }

    if (result?.error) throw result.error;

    // Tentative terminée : les verdicts sont consommés, la suivante (« refaire ») repart de zéro.
    if (gradedFromServer) await clearGrades(internalId, type, itemId);

    // Objectif du jour, série, alertes des parents : calculés après la réponse, sans faire attendre l'élève.
    if (status === "completed" || type === "course") {
      after(() => afterActivity(internalId, courseCompletedTitle ? { courseCompleted: { title: courseCompletedTitle } } : {}).catch((e) => console.error("[afterActivity]", e instanceof Error ? e.message : e)));
    }

    if (!recorded) return NextResponse.json({ success: true });
    // Rattrapage : décidé ici, pour l'élève qui joue lui-même.
    const kind = type as "exercise" | "quiz";
    const self = me.role === "child" && me.id === internalId;
    const first = !recorded.at(-1)?.training;
    const recovered = self && first && safePassed === true ? await recoverFailed(internalId, kind, String(itemId), typeof recover === "string" ? recover : null) : null;
    const failed = self && (first ? safePassed === false && safeScorePercent !== null : failedBefore);
    const { detail: _detail, ...attempt } = recorded[recorded.length - 1] as History[number] & { detail?: unknown };
    return NextResponse.json({
      success: true,
      attempt,
      notice: attemptNotice(recorded, recovered),
      recovered: isRecovered(recorded),
      recovery: failed ? await findSimilar({ id: internalId, authId: me.authId }, kind, String(itemId)) : undefined,
    });
  } catch (error: unknown) {
    console.error("Error saving activity:", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
