import { revalidatePublicPages } from "@/lib/revalidatePublic";
import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { requireRole } from "@/lib/apiAuth";
import { fetchReviewRatingOverride, saveReviewRatingOverride } from "@/lib/reviewRatingOverride";

export async function GET(req: Request) {
  const admin = await requireRole(req, ["admin"]);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    return NextResponse.json(await fetchReviewRatingOverride());
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const admin = await requireRole(req, ["admin"]);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const saved = await saveReviewRatingOverride(body);
    revalidatePublicPages();
    return NextResponse.json(saved);
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
