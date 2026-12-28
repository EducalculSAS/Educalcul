"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/components/Toast";
import { getMyProfile } from "@/lib/updateMyProfile";
import { publicAuthor, type ForumAuthor, type ForumComment, type ForumThread } from "@/lib/forumTypes";
import { forumApi } from "./forumApi";

/** Un sujet et ses actions : chacune s'affiche tout de suite et revient en arrière si le serveur refuse. */
export function useForumThread(postId: number, cache: Map<number, ForumThread>) {
  const toast = useToast();
  const [thread, setThread] = useState<ForumThread | null>(() => cache.get(postId) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<ForumAuthor | null>(null);
  // Compte les actions : une relecture partie avant l'une d'elles ne doit pas l'effacer.
  const changes = useRef(0);

  // Autre sujet ouvert : ajusté pendant le rendu, pour ne jamais montrer l'ancien.
  const [shownId, setShownId] = useState(postId);
  if (shownId !== postId) {
    setShownId(postId);
    setThread(cache.get(postId) ?? null);
    setError(null);
  }

  useEffect(() => {
    if (thread) cache.set(thread.id, thread);
  }, [thread, cache]);

  useEffect(() => {
    void getMyProfile().then((p) => setMe(publicAuthor(p)));
  }, []);

  // Sujet affiché : une réponse arrivée après qu'on l'a quitté est ignorée.
  const current = useRef<number | null>(postId);
  const load = useCallback(async () => {
    const at = changes.current;
    try {
      const next = await forumApi.thread(postId);
      if (current.current !== postId || at !== changes.current) return;
      setThread(next);
      setError(null);
    } catch (e) {
      cache.delete(postId);
      if (current.current === postId) setError((e as Error).message);
    }
  }, [postId, cache]);

  useEffect(() => {
    current.current = postId;
    void load();
    forumApi.view(postId);
    window.scrollTo({ top: 0 });
    return () => {
      current.current = null;
    };
  }, [postId, load]);

  const patchThread = (patch: (t: ForumThread) => Partial<ForumThread>) => {
    changes.current++;
    setThread((t) => (t && t.id === postId ? { ...t, ...patch(t) } : t));
  };
  const patchComment = (id: number, patch: Partial<ForumComment>) =>
    patchThread((t) => ({ comments: t.comments.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));

  /** Applique, envoie, annule en cas de refus. `true` si le serveur a accepté. */
  const attempt = async (apply: () => void, send: () => Promise<unknown>, undo: () => void, success?: string) => {
    apply();
    try {
      await send();
      if (success) toast.success(success);
      return true;
    } catch (e) {
      undo();
      toast.error((e as Error).message);
      return false;
    }
  };

  /** Change des champs du sujet ; en cas de refus, seuls ces champs reviennent. */
  const change = (patch: Partial<ForumThread>, send: () => Promise<unknown>, success?: string) => {
    if (!thread) return Promise.resolve(false);
    const before = Object.fromEntries(Object.keys(patch).map((k) => [k, thread[k as keyof ForumThread]]));
    return attempt(() => patchThread(() => patch), send, () => patchThread(() => before), success);
  };

  const toggleLike = async (commentId?: number) => {
    const current = commentId ? thread?.comments.find((c) => c.id === commentId) : thread;
    if (!current) return;
    const set = (v: { liked: boolean; like_count: number }) => (commentId ? patchComment(commentId, v) : patchThread(() => v));
    const before = { liked: current.liked, like_count: current.like_count };
    await attempt(
      () => set({ liked: !before.liked, like_count: before.like_count + (before.liked ? -1 : 1) }),
      async () => set(await forumApi.like(commentId ? { commentId } : { postId })),
      () => set(before),
    );
  };

  const toggleFollow = () => {
    const following = !thread?.following;
    void change({ following }, () => forumApi.follow(postId), following ? "Tu seras prévenu des nouvelles réponses." : "Tu ne suis plus ce sujet.");
  };

  const sendReply = async (content: string, quote: ForumComment | null) => {
    const send = () => forumApi.reply({ postId, content, quotedCommentId: quote?.id ?? null });
    const tempId = -Date.now();
    // Sans le profil, impossible de signer la réponse : elle attend alors le serveur.
    const temp: ForumComment | null = me && {
      id: tempId, content, author: me, created_at: new Date().toISOString(), updated_at: null,
      like_count: 0, liked: false, canEdit: true,
      quoted: quote && { id: quote.id, excerpt: quote.content.slice(0, 160), authorName: quote.author?.displayName ?? "Utilisateur" },
    };
    const ok = await attempt(
      () => temp && patchThread((t) => ({ comments: [...t.comments, temp] })),
      send,
      () => patchThread((t) => ({ comments: t.comments.filter((c) => c.id !== tempId) })),
      "Réponse publiée.",
    );
    if (ok) await load();
    return ok;
  };

  const deleteComment = async (id: number) => {
    const removed = thread?.comments.find((c) => c.id === id);
    if (!removed) return;
    const ok = await attempt(
      () => patchThread((t) => ({ comments: t.comments.filter((c) => c.id !== id) })),
      () => forumApi.deleteComment(id),
      () => patchThread((t) => ({ comments: [...t.comments, removed].sort((a, b) => a.created_at.localeCompare(b.created_at)) })),
      "Réponse supprimée.",
    );
    if (ok) await load();
  };

  const editComment = async (id: number, content: string) => {
    const before = thread?.comments.find((c) => c.id === id);
    if (!before) return false;
    return attempt(
      () => patchComment(id, { content, updated_at: new Date().toISOString() }),
      () => forumApi.updateComment(id, content),
      () => patchComment(id, { content: before.content, updated_at: before.updated_at }),
      "Réponse modifiée.",
    );
  };

  const editPost = (next: { title: string; content: string }) =>
    change({ ...next, updated_at: new Date().toISOString() }, () => forumApi.updatePost(postId, next), "Sujet modifié.");

  const setSolution = (commentId: number | null) =>
    change({ solved_comment_id: commentId }, () => forumApi.updatePost(postId, { solved_comment_id: commentId }), commentId ? "Réponse marquée comme solution." : "Solution retirée.");

  const moderate = (patch: { is_pinned?: boolean; is_locked?: boolean }) => change(patch, () => forumApi.updatePost(postId, patch));

  return { thread, error, toggleLike, toggleFollow, sendReply, deleteComment, editComment, editPost, setSolution, moderate };
}
