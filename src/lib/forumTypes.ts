/** Types du forum partagés entre les routes serveur et l'interface. */

export type ForumRole = "admin" | "parent" | "child";
export type ForumAudience = "tous" | "eleves" | "parents";
export type ForumFilter = "all" | "following" | "mine" | "unanswered" | "solved";
export type ForumSort = "activity" | "new" | "popular";

/** Longueur maximale d'une réponse (le serveur coupe au même endroit). */
export const COMMENT_MAX_LENGTH = 3000;

export interface ForumAuthor {
  id: number;
  displayName: string;
  role: ForumRole;
  avatar: string | null;
  equippedBorder: string | null;
  nameColor: string | null;
  featuredBadges: number[];
}

export interface ForumCategory {
  id: number;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  audience: ForumAudience;
  admin_only: boolean;
  order_index: number;
  post_count: number;
}

export interface ForumPostSummary {
  id: number;
  title: string;
  excerpt: string;
  category: { id: number; name: string; color: string | null } | null;
  author: ForumAuthor | null;
  is_pinned: boolean;
  is_locked: boolean;
  solved: boolean;
  comment_count: number;
  like_count: number;
  view_count: number;
  created_at: string;
  last_activity_at: string;
}

export interface ForumComment {
  id: number;
  content: string;
  author: ForumAuthor | null;
  created_at: string;
  updated_at: string | null;
  like_count: number;
  liked: boolean;
  quoted: { id: number; excerpt: string; authorName: string } | null;
  canEdit: boolean;
}

export interface ForumThread {
  id: number;
  title: string;
  content: string;
  category: { id: number; name: string; color: string | null } | null;
  author: ForumAuthor | null;
  is_pinned: boolean;
  is_locked: boolean;
  solved_comment_id: number | null;
  like_count: number;
  view_count: number;
  comment_count: number;
  created_at: string;
  updated_at: string | null;
  liked: boolean;
  following: boolean;
  canEdit: boolean;
  canModerate: boolean;
  canMarkSolution: boolean;
  comments: ForumComment[];
}

export const AUDIENCE_LABELS: Record<ForumAudience, string> = {
  tous: "Tout le monde",
  eleves: "Élèves",
  parents: "Parents",
};

/**
 * Auteur tel qu'il s'affiche à un AUTRE utilisateur. Un élève n'apparaît
 * jamais sous son nom de famille : pseudo, sinon prénom seul. Un adulte :
 * prénom + initiale.
 */
export function publicAuthor(row: Record<string, unknown> | null | undefined): ForumAuthor | null {
  if (!row) return null;
  const role = String(row.role || "");
  const first = String(row.first_name || "").trim();
  const last = String(row.last_name || "").trim();
  const username = String(row.child_username || "").trim();
  const displayName =
    role === "child"
      ? username || first || "Élève"
      : role === "admin"
        ? username || "Équipe Educalcul"
        : [first, last ? `${last[0].toUpperCase()}.` : ""].filter(Boolean).join(" ") || "Parent";
  return {
    id: Number(row.id),
    displayName,
    role: role as ForumAuthor["role"],
    avatar: (row.avatar as string) || null,
    equippedBorder: (row.equipped_border as string) || null,
    nameColor: (row.name_color as string) || null,
    featuredBadges: Array.isArray(row.featured_badges) ? (row.featured_badges as number[]) : [],
  };
}

export interface ForumListQuery { categoryId: number | null; q: string; filter: ForumFilter; sort: ForumSort }

/** Première vue du forum, chargée par le serveur avec la page (aucun écran d'attente). */
export interface ForumInitial {
  categories: ForumCategory[];
  thread: ForumThread | null;
  list: (ForumListQuery & { items: ForumPostSummary[]; hasMore: boolean }) | null;
}
