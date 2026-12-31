import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { saveAttemptProgress } from "@/lib/attemptProgress";
import { parseVariantId } from "@/lib/variants";
import { getAuthenticatedUser, canActOnAuthId } from "@/lib/apiAuth";

// GET: Fetch saved in-progress / completed state (answers, results, feedback...) for a quiz
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    // Variante de rattrapage : aucune copie en cours, celle du contenu d'origine reste intacte.
    if (parseVariantId(id).variant) return NextResponse.json({ progress: null });
    const { searchParams } = new URL(req.url);
    const authId = searchParams.get("userId");
    if (!authId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }
    if (!(await canActOnAuthId(me, authId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: userRecord } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("auth_id", authId)
      .maybeSingle();

    if (!userRecord) {
      return NextResponse.json({ progress: null });
    }

    const { data, error } = await supabaseAdmin
      .from("user_quiz_attempts")
      .select("progress_json, status, attempts_history")
      .eq("user_id", userRecord.id)
      .eq("quiz_id", id)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      progress: data?.progress_json || null,
      status: data?.status || null,
      attemptsHistory: data?.attempts_history || [],
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

// POST: Save in-progress / completed state for a quiz
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    if (parseVariantId(id).variant) return NextResponse.json({ success: true });
    const body = await req.json();
    const { userId, progress } = body;

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }
    if (!(await canActOnAuthId(me, userId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: userRecord, error: userError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("auth_id", userId)
      .maybeSingle();

    if (userError || !userRecord) {
      throw new Error(userError?.message || "User record not found");
    }

    await saveAttemptProgress("quiz", userRecord.id, id, progress);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
