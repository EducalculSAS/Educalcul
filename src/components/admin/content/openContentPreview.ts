/** Aperçu d'un contenu : le contenu part dans une ligne temporaire côté base,
 * puis l'onglet d'aperçu le relit via son identifiant dans l'URL.
 * `win` doit avoir été ouvert de façon SYNCHRONE au clic (avant tout await) :
 * Safari mobile bloque silencieusement un window.open() appelé après un await.
 * `requireId` : refuser aussi une réponse « ok » sans identifiant (cours). */
export async function openContentPreview(opts: {
  type: "course" | "exercise" | "quiz";
  payload: unknown;
  previewPath: string;
  win?: Window | null;
  requireId?: boolean;
}): Promise<void> {
  const { type, payload, previewPath, win, requireId } = opts;
  const res = await fetch("/api/admin/content-preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, payload }),
  });
  const data = await res.json();
  if (!res.ok || (requireId && !data.id)) {
    win?.close();
    return;
  }
  const url = `${previewPath}?pid=${data.id}`;
  if (win) win.location.href = url;
  else window.open(url, "_blank");
}
