import { quietResponse } from "@/lib/quietGuard";
import type { Block } from "@/components/admin/ExerciseBuilder";
import { getContentAccess } from "@/lib/access/content";
import { consumeCorrection, CORRECTION_QUOTA_MESSAGE } from "@/lib/access/quota";
import { NextResponse, after } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { gradeFreeAnswer } from "@/lib/gradeFreeAnswer";
import { blockMaxPoints, itemsCorrect } from "@/lib/exerciseScoring";
import { getSrs, recordResults, type SrsResult } from "@/lib/srs";
import { canSource, loadSources, parseReviewKey } from "@/lib/reviewSession";
import { afterActivity } from "@/lib/parentAlerts";
import { recordFirstGrades } from "@/lib/gradedAnswers";
import { parisDay } from "@/lib/parisDate";
import { gradeStructured, revealFor } from "@/lib/structuredGrading";
import { parseVariantId } from "@/lib/variants";
import { openVariant } from "@/lib/recoveryStore";

export const maxDuration = 60;

const FREE_TYPES = new Set(["text_input", "coding", "impossible_search"]);
const MAX_ITEMS = 60;
const AI_CONCURRENCY = 4;

interface GradeItem {
  block_id?: string;
  answer: unknown;
  /** Aperçu admin uniquement : la question complète (le contenu n'est pas encore enregistré). */
  block?: Block;
}

interface GradeResult {
  block_id?: string;
  score: number;
  max_score: number;
  is_correct: boolean;
  feedback: string;
  reveal?: unknown;
  unavailable?: boolean;
  /** Quota de corrections épuisé (pas une panne) : la question reste au barème. */
  quota?: boolean;
  comment_token?: string;
  /** Correction manuelle : la réponse est enregistrée, aucun verdict automatique. */
  pending?: boolean;
}

/** Exécute des tâches avec au plus `limit` en parallèle (appels IA). */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

/**
 * Correction d'un exercice. Deux formes :
 * - { block_id, answer, retry } : un bloc (bouton « Vérifier » d'une question, un second essai reste permis) ;
 * - { items: [{ block_id, answer }, …] } : toute la copie en UNE requête
 *   (bouton « Valider »). Avant, chaque question partait l'une après l'autre,
 *   relisait l'exercice, revérifiait l'abonnement et relançait le calcul des
 *   badges : 10 questions = 10 allers-retours en file.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rest = await quietResponse(me);
    if (rest) return rest;

    const cfg = RATE_LIMITS["ai:grade"];
    const rl = await rateLimitWithBackoff(`ai:grade:${me.authId}`, cfg.maxAttempts, cfg.windowMs);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Tu as envoyé beaucoup de corrections d'un coup : attends quelques minutes." }, { status: 429 });
    }

    const { id } = await params;
    // « 12~v » : la variante de rattrapage de l'exercice 12 ; ses verdicts restent sous cet identifiant.
    const { id: contentId, variant } = parseVariantId(id);
    const body = await req.json().catch(() => ({}));
    const batch = Array.isArray(body.items);
    const items: GradeItem[] = (batch ? body.items : [{ block_id: body.block_id, answer: body.answer, block: body.block }]).slice(0, MAX_ITEMS);

    let level = "6ème";
    let blockFor: (blockId?: string) => Block | undefined;
    let defaultPoints = 1;
    let manual = false;
    // Questions à choix (même celles que l'IA corrige) : un seul essai.
    const choiceIds = new Set<string>();

    if (id === "preview") {
      // Aperçu admin (contenu pas encore enregistré) : réservé aux admins, la question vient du corps.
      if (me.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      level = body.level || level;
      manual = body.grading_type === "manual";
      const forceAiPreview = body.grading_type === "ai";
      // Chaque question part avec son bloc COMPLET : elle est corrigée comme dans l'exercice enregistré (association,
      // catégories, QCM… ). Avant, tout était traité comme une réponse libre, donc une question « catégoriser » ou
      // « relier » ne pouvait jamais être juste dans l'aperçu.
      const previewBlocks = new Map<string, Block>();
      for (const it of items) {
        const b = it.block && typeof it.block === "object" ? it.block : null;
        const bid = String(it.block_id ?? b?.id ?? "");
        if (b && bid) previewBlocks.set(bid, b);
      }
      const legacy = { id: "legacy", title: "", content: body.question, correctAnswer: body.correctAnswer, explanation: body.explanation, type: "text_input" as const, points: body.points || 1 };
      blockFor = (blockId) => {
        const b = blockId ? previewBlocks.get(String(blockId)) : undefined;
        if (!b) return legacy;
        return forceAiPreview && !FREE_TYPES.has(b.type) ? { ...b, type: "text_input" } : b;
      };
      defaultPoints = legacy.points;
    } else if (id === "review") {
      // Séance « à revoir » : chaque question est retrouvée par sa clé du carnet d'erreurs, dans sa source d'origine.
      const keys = items.map((i) => parseReviewKey(String(i.block_id ?? ""))).filter((k): k is NonNullable<typeof k> => !!k);
      const [sources, access, state] = await Promise.all([loadSources(keys), getContentAccess(me.authId), getSrs(me.id)]);
      // Seulement le carnet : questions dues, ou travaillées aujourd'hui (nouvel essai après une erreur).
      const today = parisDay();
      const open = new Set(Object.entries(state.items).filter(([, i]) => i.due <= today || i.last === today).map(([key]) => key));
      const blocks = new Map<string, Block>();
      for (const [key, src] of sources) {
        // Une clé envoyée à la main ne doit pas révéler la solution d'un contenu fermé.
        if (!open.has(key) || !canSource(access, src)) continue;
        blocks.set(key, src.block);
        if (src.level) level = src.level;
      }
      blockFor = (blockId) => (blockId ? blocks.get(blockId) : undefined);
    } else {
      const { data: exercise, error } = await supabaseAdmin
        .from("exercises")
        .select("id, level, difficulty_level, grading_type, points_reward, content_json, status, course_id, category")
        .eq("id", contentId)
        .maybeSingle();
      if (error || !exercise) return NextResponse.json({ error: "Exercise not found" }, { status: 404 });
      if (me.role !== "admin" && exercise.status !== "published") return NextResponse.json({ error: "Exercise not found" }, { status: 404 });

      // Pas de correction (donc pas de solution) pour un exercice fermé par la formule.
      if (!(await getContentAccess(me.authId)).canExercise(exercise)) {
        return NextResponse.json({ error: "Ce contenu est réservé aux plans payants." }, { status: 403 });
      }

      if (variant) {
        const open = me.role === "child" ? await openVariant(me.id, "exercise", contentId) : null;
        if (!open) return NextResponse.json({ error: "Exercise not found" }, { status: 404 });
        exercise.content_json = open.content;
      }

      // Niveau de la base, jamais du client : il ne doit pas pouvoir influencer le verdict.
      level = exercise.level || level;
      const blocks = new Map<string, Block>();
      for (const page of Array.isArray(exercise.content_json) ? exercise.content_json : []) {
        for (const b of page?.blocks ?? []) {
          if (!b?.id) continue;
          blocks.set(b.id, b);
          if (!FREE_TYPES.has(b.type)) choiceIds.add(b.id);
        }
      }
      const forceAi = exercise.grading_type === "ai";
      manual = exercise.grading_type === "manual";
      blockFor = (blockId) => {
        const b = blockId ? blocks.get(blockId) : undefined;
        return b && forceAi && !FREE_TYPES.has(b.type) ? { ...b, type: "text_input" } : b;
      };
      defaultPoints = exercise.points_reward || 1;
    }

    const results = await mapLimit(items, AI_CONCURRENCY, async (item): Promise<GradeResult> => {
      const block = blockFor(item.block_id);
      if (!block) {
        return { block_id: item.block_id, score: 0, max_score: 0, is_correct: false, feedback: "Question introuvable." };
      }
      const maxPoints = blockMaxPoints(block, defaultPoints);
      const isImage = typeof item.answer === "string" && item.answer.startsWith("data:image");

      // Correction manuelle : la réponse est conservée telle quelle, sans verdict ni révélation de la solution.
      if (manual) {
        return { block_id: item.block_id, score: 0, max_score: maxPoints, is_correct: false, pending: true, feedback: "Réponse enregistrée : elle sera corrigée par ton professeur." };
      }

      if (FREE_TYPES.has(block.type) || isImage) {
        if (!(await consumeCorrection(me.authId))) {
          return { block_id: item.block_id, score: 0, max_score: maxPoints, is_correct: false, unavailable: true, quota: true, feedback: CORRECTION_QUOTA_MESSAGE };
        }
        const r = await gradeFreeAnswer({
          question: block.content || "",
          correctAnswer: block.correctAnswer ?? "",
          studentAnswer: item.answer,
          explanation: block.explanation,
          level,
          maxPoints,
          mode: block.type === "impossible_search" ? "justification" : "numeric",
        });
        return { block_id: item.block_id, score: r.score, max_score: maxPoints, is_correct: r.is_correct, feedback: r.feedback, comment_token: r.comment_token, unavailable: r.unavailable, reveal: r.unavailable ? undefined : revealFor(block) };
      }

      // Associations, catégories, trous : un point par élément bien placé (pas de « tout ou rien »).
      const partial = itemsCorrect(block, item.answer);
      if (partial) {
        const all = partial.correct === partial.total;
        const score = Math.round(((maxPoints * partial.correct) / partial.total) * 100) / 100;
        const unit = block.type === "matching" ? "association" : block.type === "categorize" ? "élément bien classé" : "réponse";
        return {
          block_id: item.block_id,
          score,
          max_score: maxPoints,
          is_correct: all,
          feedback: all ? "Bonne réponse !" : partial.correct === 0 ? "Aucune bonne réponse cette fois." : `${partial.correct} sur ${partial.total} : ${partial.correct} ${unit}${partial.correct > 1 && unit !== "élément bien classé" ? "s" : ""} correct${partial.correct > 1 ? "s" : ""}.`,
          reveal: revealFor(block),
        };
      }

      const ok = gradeStructured(block, item.answer);
      return {
        block_id: item.block_id,
        score: ok ? maxPoints : 0,
        max_score: maxPoints,
        is_correct: ok,
        feedback: ok ? "Bonne réponse !" : "Ce n'est pas la bonne réponse.",
        reveal: revealFor(block),
      };
    });

    // Verdicts gardés côté serveur : la note de la tentative en est la somme (voir /api/child/activities).
    // Rien pour un quota épuisé : sans verdict, la question vaut 0 et reste au barème.
    // Parent et admin (essais) : leur note n'est pas tirée de ces verdicts.
    const waiting = new Set<string>();
    if (me.role === "child" && id !== "preview" && id !== "review" && !manual) {
      const kept = await recordFirstGrades(me.id, "exercise", id, results.filter((r) => r.block_id && !r.pending && !r.quota).map((r) => ({
        blockId: String(r.block_id), score: r.score, maxScore: r.unavailable ? 0 : r.max_score, isCorrect: r.is_correct,
        retry: !batch && body.retry === true && !choiceIds.has(String(r.block_id)),
      })));
      for (const r of results) {
        const v = kept.get(String(r.block_id));
        if (!v || r.unavailable) continue;
        // Premier essai manqué : pas de solution avant le second.
        if (v.provisional) {
          waiting.add(String(r.block_id));
          r.reveal = undefined;
          continue;
        }
        if (v.score === r.score && v.isCorrect === r.is_correct) continue;
        r.score = v.score;
        r.is_correct = v.isCorrect;
        r.feedback = "Tu as déjà vu la correction : ta première réponse est gardée.";
        r.comment_token = undefined;
      }
    }

    // Carnet d'erreurs : une question ratée y entre, une question revue y avance (une seule écriture par envoi).
    // La variante n'entre pas au carnet : il ne sait relire que les questions d'origine.
    if (id !== "preview" && !manual && !variant) {
      const srsResults: SrsResult[] = [];
      for (const r of results) {
        if (r.unavailable || !r.block_id || !blockFor(r.block_id) || waiting.has(r.block_id)) continue;
        const key = id === "review" ? parseReviewKey(r.block_id) : { kind: "exercise" as const, ref: id, block: r.block_id };
        if (key) srsResults.push({ ...key, correct: r.is_correct });
      }
      await recordResults(me.id, srsResults, { review: id === "review" }).catch((e) => console.error("[srs]", e instanceof Error ? e.message : e));
      // Une séance « à revoir » compte dans l'objectif du jour et la série.
      if (id === "review" && srsResults.length) after(() => afterActivity(me.id).catch(() => {}));
    }

    // Badges : une seule vérification par envoi (en arrière-plan).
    if (id !== "preview" && id !== "review" && !manual && results.some((r) => !r.unavailable)) {
      const selfOrigin = new URL(req.url).origin;
      fetch(`${selfOrigin}/api/child/check-badges`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: req.headers.get("authorization") || "" },
        body: JSON.stringify({ authId: me.authId }),
      }).catch(() => {});
    }

    if (batch) return NextResponse.json({ results });
    const r = results[0];
    if (r.unavailable) return NextResponse.json({ unavailable: true, quota: r.quota, feedback: r.feedback });
    return NextResponse.json(r);
  } catch (error: unknown) {
    console.error("Error grading exercise:", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
