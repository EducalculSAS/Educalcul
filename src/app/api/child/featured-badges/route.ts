import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser, canActOnAuthId } from "@/lib/apiAuth";

export async function POST(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { authId, badgeIds } = await req.json(); // badgeIds: number[3]
    if (!authId || !Array.isArray(badgeIds)) return NextResponse.json({ error: "Invalid" }, { status: 400 });
    if (!(await canActOnAuthId(me, authId))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data: user } = await supabaseAdmin.from("users").select("id").eq("auth_id", authId).single();
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Verify user owns these badges. On ne garde que des entiers valides et
    // des badges réellement possédés (le reste est ignoré silencieusement).
    const { data: owned } = await supabaseAdmin.from("user_badges").select("badge_id").eq("user_id", user.id);
    const ownedIds = new Set((owned || []).map(b => b.badge_id));
    const valid = badgeIds
      .slice(0, 3)
      .filter((id) => Number.isInteger(id) && ownedIds.has(id));

    const { error } = await supabaseAdmin.from("users").update({ featured_badges: valid }).eq("id", user.id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
