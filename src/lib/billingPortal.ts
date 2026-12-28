/**
 * Ouvre le portail Stripe dans un nouvel onglet. L'onglet est ouvert tout de suite au clic : Safari bloque un
 * `window.open` lancé après un appel réseau. Onglet bloqué : le portail s'ouvre dans la page.
 * Renvoie vrai si un onglet s'est ouvert sur le portail.
 */
export async function openBillingPortal(): Promise<boolean> {
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const response = await fetch("/api/create-portal-session", { method: "POST" });
    const { url } = await response.json();
    if (!url) throw new Error("Portail indisponible");
    if (tab) tab.location.href = url;
    else window.location.href = url;
    return Boolean(tab);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
