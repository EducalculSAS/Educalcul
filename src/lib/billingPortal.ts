/**
 * Ouvre le portail Stripe dans un nouvel onglet. L'onglet est ouvert tout de suite au clic : Safari bloque un
 * `window.open` lancé après un appel réseau. Onglet bloqué : le portail s'ouvre dans la page.
 * `opened` : un onglet s'est ouvert sur le portail ; `error` : le message à montrer.
 */
export async function openBillingPortal(): Promise<{ opened: boolean; error?: string }> {
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  let message = "Impossible d'accéder au portail de paiement.";
  try {
    const response = await fetch("/api/create-portal-session", { method: "POST" });
    const { url, error } = await response.json();
    if (url) {
      if (tab) tab.location.href = url;
      else window.location.href = url;
      return { opened: Boolean(tab) };
    }
    if (response.status === 404 && error) message = error;
  } catch (e) {
    console.error("Portail de paiement :", e);
  }
  tab?.close();
  return { opened: false, error: message };
}
