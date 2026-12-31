import { NextResponse } from "next/server";
import { forumTextIssue, FORUM_FILTER_MESSAGE } from "@/lib/forumFilter";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { loadForumThread } from "@/lib/forumRead";
import { notify } from "@/lib/notify";
import {
  CONTENT_MAX, TITLE_MAX, TITLE_MIN,
  cleanText, loadVisiblePost, parseId, threadLink,
} from "@/lib/forum";


/** Un sujet complet : message, réponses, j'aime et suivi de l'utilisateur. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const id = parseId((await params).id);
    const thread = id ? await loadForumThread(me, id) : null;
    if (!thread) return NextResponse.json({ error: "Sujet introuvable" }, { status: 404 });
    return NextResponse.json(thread);
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    const id = parseId((await params).id);
    const post = id ? await loadVisiblePost(me, id) : null;
    if (!id || !post) return NextResponse.json({ error: "Sujet introuvable" }, { status: 404 });
    if (me.role !== "admin" && post.author_id !== me.id) {
      return NextResponse.json({ error: "Interdit" }, { status: 403 });
    }

    const { error } = await supabaseAdmin.from("forum_posts").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

/**
 * Modifier un sujet :
 *  - titre / message : auteur ou admin ;
 *  - épingler / verrouiller : admin ;
 *  - meilleure réponse (solved_comment_id) : auteur ou admin, et la réponse
 *    doit appartenir à CE sujet.
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    const id = parseId((await params).id);
    const post = id ? await loadVisiblePost(me, id) : null;
    if (!id || !post) return NextResponse.json({ error: "Sujet introuvable" }, { status: 404 });

    const isAdmin = me.role === "admin";
    const isAuthor = post.author_id === me.id;
    if (!isAdmin && !isAuthor) return NextResponse.json({ error: "Interdit" }, { status: 403 });

    if (post.is_locked && !isAdmin) return NextResponse.json({ error: "Ce sujet est verrouillé." }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const updates: Record<string, unknown> = {};

    if (body.title !== undefined) {
      const title = cleanText(body.title, TITLE_MAX).replace(/\n+/g, " ");
      if (title.length < TITLE_MIN) return NextResponse.json({ error: "Titre trop court." }, { status: 400 });
      updates.title = title;
    }
    if (body.content !== undefined) {
      const content = cleanText(body.content, CONTENT_MAX);
      if (content.length < 2) return NextResponse.json({ error: "Message vide." }, { status: 400 });
      updates.content = content;
    }
    if (me.role !== "admin") {
      const issue = forumTextIssue(`${updates.title ?? ""}\n${updates.content ?? ""}`);
      if (issue) return NextResponse.json({ error: FORUM_FILTER_MESSAGE[issue], code: "filtre" }, { status: 422 });
    }
    if (updates.title !== undefined || updates.content !== undefined) updates.updated_at = new Date().toISOString();

    if (isAdmin && typeof body.is_pinned === "boolean") updates.is_pinned = body.is_pinned;
    if (isAdmin && typeof body.is_locked === "boolean") updates.is_locked = body.is_locked;

    let newSolution: { id: number; author_id: number | null } | null = null;
    if (body.solved_comment_id !== undefined) {
      if (body.solved_comment_id === null) updates.solved_comment_id = null;
      else {
        const commentId = parseId(body.solved_comment_id);
        const { data: comment } = commentId
          ? await supabaseAdmin.from("forum_comments").select("id, post_id, author_id").eq("id", commentId).maybeSingle()
          : { data: null };
        if (!comment || comment.post_id !== id) {
          return NextResponse.json({ error: "Réponse introuvable dans ce sujet." }, { status: 400 });
        }
        updates.solved_comment_id = comment.id;
        newSolution = comment;
      }
    }

    if (Object.keys(updates).length === 0) return NextResponse.json({ error: "Rien à modifier" }, { status: 400 });

    const { error } = await supabaseAdmin.from("forum_posts").update(updates).eq("id", id);
    if (error) throw error;

    // Prévenir l'auteur de la réponse retenue (sauf s'il l'a choisie lui-même).
    if (newSolution?.author_id && newSolution.author_id !== me.id && newSolution.id !== post.solved_comment_id) {
      const { data: target } = await supabaseAdmin
        .from("users")
        .select("auth_id, role")
        .eq("id", newSolution.author_id)
        .maybeSingle();
      if (target?.auth_id) {
        await notify({
          userId: target.auth_id,
          type: "forum_solution",
          title: "Ta réponse a été choisie comme solution",
          link: threadLink(target.role, id),
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
