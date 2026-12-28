import { NextResponse } from "next/server";
import { forumTextIssue, FORUM_FILTER_MESSAGE } from "@/lib/forumFilter";
import { unverifiedParentResponse } from "@/lib/emailVerification";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import {
  CONTENT_MAX, TITLE_MAX, TITLE_MIN,
  canSeeAudience, cleanText, parseId,
} from "@/lib/forum";
import { forumListQuery, listForumPosts } from "@/lib/forumRead";

/** Liste des sujets (voir `listForumPosts`). */
export async function GET(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    return NextResponse.json(await listForumPosts(me, forumListQuery((key) => new URL(req.url).searchParams.get(key))));
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    const unverified = await unverifiedParentResponse(me);
    if (unverified) return unverified;

    const config = RATE_LIMITS["forum:post"];
    const rl = await rateLimitWithBackoff(`forum:post:${me.authId}`, config.maxAttempts, config.windowMs);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop de sujets créés, réessaie plus tard." }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const title = cleanText(body.title, TITLE_MAX).replace(/\n+/g, " ");
    const content = cleanText(body.content, CONTENT_MAX);
    const categoryId = parseId(body.categoryId);

    if (title.length < TITLE_MIN) {
      return NextResponse.json({ error: `Le titre doit faire au moins ${TITLE_MIN} caractères.` }, { status: 400 });
    }
    if (content.length < 2) return NextResponse.json({ error: "Écris ton message." }, { status: 400 });
    if (!categoryId) return NextResponse.json({ error: "Choisis une catégorie." }, { status: 400 });
    // Filtre avant publication (coordonnées, insultes) : l'équipe n'y est pas soumise.
    const issue = me.role === "admin" ? null : forumTextIssue(`${title}\n${content}`);
    if (issue) return NextResponse.json({ error: FORUM_FILTER_MESSAGE[issue], code: "filtre" }, { status: 422 });

    // La catégorie doit être visible par l'auteur, et ouverte à la
    // publication (les Annonces sont réservées à l'équipe).
    const { data: category } = await supabaseAdmin
      .from("forum_categories")
      .select("id, audience, admin_only")
      .eq("id", categoryId)
      .maybeSingle();
    if (!category || !canSeeAudience(me.role, category.audience)) {
      return NextResponse.json({ error: "Catégorie introuvable." }, { status: 404 });
    }
    if (category.admin_only && me.role !== "admin") {
      return NextResponse.json({ error: "Seule l'équipe peut publier dans cette catégorie." }, { status: 403 });
    }

    const { data, error } = await supabaseAdmin
      .from("forum_posts")
      .insert({ title, content, category_id: categoryId, author_id: me.id })
      .select("id")
      .single();
    if (error) throw error;

    // L'auteur suit son sujet : il est prévenu des réponses.
    await supabaseAdmin.from("forum_follows").insert({ user_id: me.id, post_id: data.id });

    return NextResponse.json({ id: data.id });
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
