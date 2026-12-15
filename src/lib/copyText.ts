/**
 * Copie un texte dans le presse-papiers. Renvoie false si c'est impossible
 * (navigateur qui refuse l'accès, page non sécurisée, ancien Safari) : l'appelant
 * affiche alors un message au lieu de prétendre que c'est copié.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* on tente la méthode de secours ci-dessous */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
