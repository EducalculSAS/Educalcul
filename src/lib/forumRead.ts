import { supabaseAdmin } from "@/lib/supabaseClient";
import {
  AUTHOR_COLUMNS, PAGE_SIZE, audiencesFor, cleanText, ilikePattern, loadVisiblePost, parseId, publicAuthor,
} from "@/lib/forum";
import type {
  ForumCategory, ForumComment, ForumFilter, ForumInitial, ForumListQuery, ForumPostSummary, ForumSort, ForumThread,
} from "@/lib/forumTypes";

/** Lectures du forum, partagées par les routes et par les pages serveur (qui livrent la liste ou le sujet avec la page). */

interface Reader { id: number; role: string }

/** Ligne renvoyée par la requête de liste (la chaîne `select` est dynamique, le type n'est donc pas déduit). */
interface ForumListRow {
  id: number;
  title: string;
  content: string | null;
  is_pinned: boolean | null;
  is_locked: boolean | null;
  solved_comment_id: number | null;
  comment_count: number | null;
  like_count: number | null;
  view_count: number | null;
  created_at: string;
  last_activity_at: string;
  category: { id: number; name: string; color: string | null; audience: string } | null;
  author: Record<string, unknown> | null;
}

const FILTERS: ForumFilter[] = ["all", "following", "mine", "unanswered", "solved"];
const SORTS: ForumSort[] = ["activity", "new", "popular"];

/** Demande de liste nettoyée, à partir de paramètres d'adresse. */
export function forumListQuery(get: (key: string) => string | null): ForumListQuery & { offset: number } {
  return {
    categoryId: parseId(get("category")),
    filter: (FILTERS.includes(get("filter") as ForumFilter) ? get("filter") : "all") as ForumFilter,
    sort: (SORTS.includes(get("sort") as ForumSort) ? get("sort") : "activity") as ForumSort,
    q: cleanText(get("q"), 80),
    offset: Math.max(0, Math.min(5000, Number(get("offset")) || 0)),
  };
}

/**
 * Liste des sujets, filtrée côté serveur et paginée : catégorie, recherche,
 * filtre (suivis, mes sujets, sans réponse, résolus), tri. Uniquement les
 * catégories que l'utilisateur a le droit de voir.
 */
export async function listForumPosts(me: Reader, { categoryId, filter, sort, q, offset }: ForumListQuery & { offset: number }) {
  let query = supabaseAdmin
    .from("forum_posts")
    .select(
      `id, title, content, is_pinned, is_locked, solved_comment_id, comment_count, like_count, view_count, created_at, last_activity_at,
       category:forum_categories!category_id!inner(id, name, color, audience),
       author:user_public_profiles!author_id(${AUTHOR_COLUMNS})${
         // « Suivis » : jointure sur les abonnements plutôt qu'une liste
         // d'identifiants (qui aurait été plafonnée à 1000 sujets).
         filter === "following" ? ", forum_follows!inner(user_id)" : ""
       }`,
    )
    .in("category.audience", audiencesFor(me.role));

  if (categoryId) query = query.eq("category_id", categoryId);
  if (q.length >= 2) {
    const pattern = ilikePattern(q);
    query = query.or(`title.ilike."${pattern}",content.ilike."${pattern}"`);
  }
  if (filter === "mine") query = query.eq("author_id", me.id);
  if (filter === "unanswered") query = query.eq("comment_count", 0);
  if (filter === "solved") query = query.not("solved_comment_id", "is", null);
  if (filter === "following") query = query.eq("forum_follows.user_id", me.id);

  // Les sujets épinglés restent en tête, sauf en recherche.
  if (q.length < 2) query = query.order("is_pinned", { ascending: false });
  if (sort === "new") query = query.order("created_at", { ascending: false });
  else if (sort === "popular") {
    query = query
      .order("like_count", { ascending: false })
      .order("comment_count", { ascending: false })
      .order("view_count", { ascending: false });
  } else query = query.order("last_activity_at", { ascending: false });
  query = query.order("id", { ascending: false });

  // Un de plus que la page pour savoir s'il en reste.
  const { data, error } = await query.range(offset, offset + PAGE_SIZE).returns<ForumListRow[]>();
  if (error) throw error;

  const rows = data ?? [];
  const items: ForumPostSummary[] = rows.slice(0, PAGE_SIZE).map((p) => ({
    id: p.id,
    title: p.title,
    excerpt: String(p.content || "").replace(/\s+/g, " ").slice(0, 220),
    category: p.category ? { id: p.category.id, name: p.category.name, color: p.category.color } : null,
    author: publicAuthor(p.author),
    is_pinned: !!p.is_pinned,
    is_locked: !!p.is_locked,
    solved: p.solved_comment_id != null,
    comment_count: p.comment_count ?? 0,
    like_count: p.like_count ?? 0,
    view_count: p.view_count ?? 0,
    created_at: p.created_at,
    last_activity_at: p.last_activity_at,
  }));
  return { items, hasMore: rows.length > PAGE_SIZE };
}

/** Catégories visibles par l'utilisateur, avec leur nombre de sujets. */
export async function listForumCategories(me: Reader): Promise<ForumCategory[]> {
  const { data, error } = await supabaseAdmin
    .from("forum_categories")
    .select("id, name, description, icon, color, audience, admin_only, order_index, forum_posts(count)")
    .in("audience", audiencesFor(me.role))
    .order("order_index", { ascending: true });
  if (error) throw error;

  return (data ?? []).map((c) => {
    const { forum_posts, ...rest } = c as typeof c & { forum_posts: { count: number }[] };
    return { ...rest, post_count: forum_posts?.[0]?.count ?? 0 } as ForumCategory;
  });
}

const MAX_COMMENTS = 500;

/** Lignes lues (les chaînes `select` sont dynamiques : le type n'est pas déduit). */
interface ForumCommentRow {
  id: number;
  content: string | null;
  author: Record<string, unknown> | null;
  author_id: number | null;
  created_at: string;
  updated_at: string | null;
  like_count: number | null;
  quoted_comment_id: number | null;
}
interface ForumPostRow {
  id: number;
  title: string;
  content: string;
  category: { id: number; name: string; color: string | null } | null;
  author: Record<string, unknown> | null;
  author_id: number | null;
  is_pinned: boolean | null;
  is_locked: boolean | null;
  solved_comment_id: number | null;
  like_count: number | null;
  view_count: number | null;
  comment_count: number | null;
  created_at: string;
  updated_at: string | null;
}

/** Un sujet complet : message, réponses, j'aime et suivi de l'utilisateur. Null s'il n'existe pas ou ne lui est pas ouvert. */
export async function loadForumThread(me: Reader, id: number): Promise<ForumThread | null> {
  const [visible, { data: post, error }, { data: comments }, { data: follow }] = await Promise.all([
    loadVisiblePost(me, id),
    supabaseAdmin
      .from("forum_posts")
      .select(`id, title, content, author_id, is_pinned, is_locked, solved_comment_id, like_count, view_count, comment_count, created_at, updated_at,
               category:forum_categories!category_id(id, name, color),
               author:user_public_profiles!author_id(${AUTHOR_COLUMNS})`)
      .eq("id", id)
      .single<ForumPostRow>(),
    supabaseAdmin
      .from("forum_comments")
      .select(`id, content, author_id, created_at, updated_at, like_count, quoted_comment_id,
               author:user_public_profiles!author_id(${AUTHOR_COLUMNS})`)
      .eq("post_id", id)
      .order("created_at", { ascending: true })
      .limit(MAX_COMMENTS)
      .returns<ForumCommentRow[]>(),
    supabaseAdmin.from("forum_follows").select("post_id").eq("user_id", me.id).eq("post_id", id).maybeSingle(),
  ]);
  if (!visible) return null;
  if (error || !post) throw error ?? new Error("Sujet introuvable");

  const commentRows = comments ?? [];
  const commentIds = commentRows.map((c) => c.id);
  const likeFilter = commentIds.length
    ? `post_id.eq.${id},comment_id.in.(${commentIds.join(",")})`
    : `post_id.eq.${id}`;
  const { data: myLikes } = await supabaseAdmin
    .from("forum_likes")
    .select("post_id, comment_id")
    .eq("user_id", me.id)
    .or(likeFilter);
  const likedComments = new Set((myLikes ?? []).map((l) => l.comment_id).filter(Boolean));
  const likedPost = (myLikes ?? []).some((l) => l.post_id === id);

  const byId = new Map(commentRows.map((c) => [c.id, c]));
  const isAdmin = me.role === "admin";
  const p = post;

  const thread: ForumThread = {
    id: p.id,
    title: p.title,
    content: p.content,
    category: p.category ? { id: p.category.id, name: p.category.name, color: p.category.color } : null,
    author: publicAuthor(p.author),
    is_pinned: !!p.is_pinned,
    is_locked: !!p.is_locked,
    solved_comment_id: p.solved_comment_id,
    like_count: p.like_count ?? 0,
    view_count: p.view_count ?? 0,
    comment_count: p.comment_count ?? 0,
    created_at: p.created_at,
    // La base remplit updated_at dès la création : sans ce test, tout sujet serait « modifié ».
    updated_at: p.updated_at === p.created_at ? null : p.updated_at,
    liked: likedPost,
    following: !!follow,
    canEdit: isAdmin || p.author_id === me.id,
    canModerate: isAdmin,
    canMarkSolution: isAdmin || p.author_id === me.id,
    comments: commentRows.map((c): ForumComment => {
      const quoted = c.quoted_comment_id ? byId.get(c.quoted_comment_id) : null;
      return {
        id: c.id,
        content: c.content ?? "",
        author: publicAuthor(c.author),
        created_at: c.created_at,
        updated_at: c.updated_at,
        like_count: c.like_count ?? 0,
        liked: likedComments.has(c.id),
        quoted: quoted
          ? {
              id: quoted.id,
              excerpt: String(quoted.content || "").replace(/\s+/g, " ").slice(0, 160),
              authorName: publicAuthor(quoted.author)?.displayName ?? "Utilisateur",
            }
          : null,
        canEdit: isAdmin || c.author_id === me.id,
      };
    }),
  };
  return thread;
}

/** Ce que la page du forum affiche en arrivant, selon son adresse (`?t=` sujet, `?c=` catégorie, `?q=`, `?f=`, `?s=`). */
export async function loadForumInitial(me: Reader, sp: Record<string, string | string[] | undefined>): Promise<ForumInitial> {
  const get = (...keys: string[]) => keys.map((k) => sp[k]).find((v): v is string => typeof v === "string" && !!v) ?? null;
  const threadId = parseId(get("t", "postId"));
  const params: Record<string, string | null> = { category: get("c", "categoryId"), q: get("q"), filter: get("f"), sort: get("s") };
  const query = forumListQuery((key) => params[key] ?? null);
  const [categories, thread, list] = await Promise.all([
    listForumCategories(me),
    threadId ? loadForumThread(me, threadId) : null,
    threadId ? null : listForumPosts(me, query),
  ]);
  return { categories, thread, list: list && { categoryId: query.categoryId, q: query.q, filter: query.filter, sort: query.sort, ...list } };
}
