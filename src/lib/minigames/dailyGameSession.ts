import { quietResponse } from "@/lib/quietGuard";
import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { getRules } from "@/lib/access/account";
import { checkMinigames } from "@/lib/access/quota";
import { parisDay } from "@/lib/parisDate";
import { gradeLevelToPalier } from "@/lib/minigames/levels";
import { getGameTypeConfig, type MinigameType } from "@/lib/minigames/gameTypes";
import { alreadyCompletedToday, closeOpenSessions } from "@/lib/minigames/oncePerDay";
import { correctSheet, type SheetQuestion } from "@/lib/minigames/correction";

/** Démarre la partie du jour pour un jeu "à paliers" donné : le contenu est
 * fixe (5 questions du palier de l'enfant par jour) — pas une génération à
 * la demande. Un compte gratuit ne répond qu'aux `freeQuestionCount`
 * premières questions de la fiche ; un compte premium a accès aux 5. Une
 * seule partie complétée par jour et par jeu :
 * le contenu du jour ne se rejoue pas pour gonfler le score (indépendant du
 * compteur global `minigames_per_day`, qui continue de s'appliquer en
 * plus). Logique partagée par calcul-mental/énigmes/suites/langues — seules
 * les routes fines par jeu diffèrent (src/app/api/child/minigames/*). */
export async function startDailyGameSession(gameType: MinigameType, req: Request): Promise<NextResponse> {
  try {
    const gameConfig = getGameTypeConfig(gameType);
    if (!gameConfig) return NextResponse.json({ error: "Jeu inconnu." }, { status: 400 });

    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rest = await quietResponse(me);
    if (rest) return rest;

    const rlConfig = RATE_LIMITS["minigames:play"];
    const rl = await rateLimitWithBackoff(`minigames:play:${me.id}`, rlConfig.maxAttempts, rlConfig.windowMs);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop de parties lancées, réessaie dans un instant." }, { status: 429 });
    }

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, grade_level")
      .eq("auth_id", me.authId)
      .maybeSingle();
    if (!user) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });

    const gradeLevel = user.grade_level || "6eme";
    const palierCode = gradeLevelToPalier(gradeLevel);
    if (!palierCode || !gameConfig.palierCodes.includes(palierCode)) {
      return NextResponse.json({ error: "Ce mini-jeu n'est pas encore disponible pour ton niveau." }, { status: 400 });
    }

    const today = parisDay();

    // Une seule partie par jour et par jeu — le contenu est le même pour
    // tout le monde du palier, pas question de le rejouer.
    if (await alreadyCompletedToday(user.id, gameType)) {
      return NextResponse.json({ error: "Tu as déjà fait ce mini-jeu aujourd'hui, reviens demain." }, { status: 400 });
    }

    const isPremium = (await getRules(me.authId)).minigames_full_sheet;

    const { data: sheet } = await supabaseAdmin
      .from("minigame_daily_sheets")
      .select("id, questions")
      .eq("game_type", gameType)
      .eq("palier_code", palierCode)
      .eq("for_date", today)
      .eq("tier", "free")
      .eq("is_archived", false)
      .maybeSingle();

    if (!sheet) {
      return NextResponse.json({ error: "Le contenu du jour n'est pas encore prêt pour ton niveau." }, { status: 404 });
    }

    const allQuestions = (sheet.questions || []) as { prompt: string; answer: number | string }[];
    // Compte gratuit : seulement les N premières questions de la fiche.
    // Compte premium : la fiche entière. Un seul lot généré par jour — plus
    // de fiche bonus séparée (voir gameTypes.ts:freeQuestionCount).
    const questions = isPremium ? allQuestions : allQuestions.slice(0, gameConfig.freeQuestionCount);

    if (questions.length === 0) {
      return NextResponse.json({ error: "Fiche vide." }, { status: 404 });
    }

    // Le quota n'est pris qu'ici, la fiche trouvée : un jour sans fiche ne coûte pas de partie.
    const access = await checkMinigames(me.authId, gameType);
    if (!access.allowed) {
      return NextResponse.json({ error: access.reason }, { status: 403 });
    }

    await closeOpenSessions(user.id, gameType);
    const { data: session, error } = await supabaseAdmin
      .from("minigame_sessions")
      .insert({
        user_id: user.id,
        game_type: gameType,
        grade_level: gradeLevel,
        content_json: { palierCode, forDate: today, sheetIds: [sheet.id], questionCount: questions.length },
        status: "in_progress",
      })
      .select("id")
      .single();

    if (error || !session) {
      return NextResponse.json({ error: sanitizeErrorMessage(error?.message || "Impossible de démarrer la partie.") }, { status: 500 });
    }

    return NextResponse.json({
      sessionId: session.id,
      questions: questions.map((q, i) => ({ index: i, prompt: q.prompt })),
      answerType: gameConfig.answerType,
      isPremium,
      remaining: access.remaining,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}

/** Termine une partie : compare les réponses envoyées aux bonnes réponses
 * stockées côté serveur (jamais transmises au client tant que la partie
 * n'est pas finie) et calcule le score réel. Comparaison numérique (tolérance
 * flottante) ou texte (normalisée : espaces/casse/accents) selon le jeu. */
export async function submitDailyGameSession(gameType: MinigameType, sessionId: string, request: Request): Promise<NextResponse> {
  try {
    const gameConfig = getGameTypeConfig(gameType);
    if (!gameConfig) return NextResponse.json({ error: "Jeu inconnu." }, { status: 400 });

    const me = await getAuthenticatedUser(request);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rest = await quietResponse(me);
    if (rest) return rest;

    const body = await request.json();
    const answers: { index: number; value: number | string }[] = Array.isArray(body?.answers) ? body.answers : [];
    const durationSeconds = Number.isFinite(body?.durationSeconds) ? Math.max(0, Math.floor(body.durationSeconds)) : null;

    const { data: user } = await supabaseAdmin.from("users").select("id").eq("auth_id", me.authId).maybeSingle();
    if (!user) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });

    const { data: session } = await supabaseAdmin
      .from("minigame_sessions")
      .select("id, user_id, game_type, status, content_json")
      .eq("id", sessionId)
      .maybeSingle();

    if (!session || session.game_type !== gameType) {
      return NextResponse.json({ error: "Partie introuvable" }, { status: 404 });
    }
    if (session.user_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (session.status !== "in_progress") {
      return NextResponse.json({ error: "Cette partie est déjà terminée." }, { status: 400 });
    }

    // Vérifié aussi à la remise : deux parties ouvertes en même temps ne comptent qu'une fois.
    if (await alreadyCompletedToday(user.id, gameType)) {
      return NextResponse.json({ error: "Tu as déjà fait ce mini-jeu aujourd'hui, reviens demain." }, { status: 400 });
    }

    const { sheetIds, questionCount } = session.content_json as { sheetIds: string[]; questionCount: number };
    const { data: sheetRows } = await supabaseAdmin
      .from("minigame_daily_sheets")
      .select("id, questions")
      .in("id", sheetIds || []);

    // Même tranche qu'au démarrage (les N premières questions de la fiche,
    // N = questionCount figé à ce moment-là) — indépendant d'un éventuel
    // changement d'abonnement en cours de partie.
    const allQuestions = (sheetRows?.[0]?.questions || []) as { prompt: string; answer: number | string }[];
    const questions = allQuestions.slice(0, questionCount);

    // Correction complète (une ligne par question) : renvoyée maintenant que la partie est close et ne peut plus être rejouée.
    const correction = correctSheet(questions as SheetQuestion[], answers, gameConfig.answerType);
    const correct = correction.filter((l) => l.correct).length;
    const detail = correction.filter((l) => l.given !== null).map((l) => ({ index: l.index, correct: l.correct }));

    const maxScore = questions.length;

    await supabaseAdmin
      .from("minigame_sessions")
      .update({
        answer_json: { answers, detail },
        score: correct,
        max_score: maxScore,
        duration_seconds: durationSeconds,
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", sessionId);

    return NextResponse.json({ score: correct, maxScore, detail, correction, durationSeconds });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
