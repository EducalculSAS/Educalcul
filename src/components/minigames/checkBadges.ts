/** Après une partie réussie : un badge manqué ici est rattrapé à la prochaine visite de « Mes trophées ». */
export async function checkBadges() {
  try {
    const { supabase } = await import("@/lib/supabaseClient");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await fetch("/api/child/check-badges", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ authId: session.user.id }),
    });
  } catch { /* sans gravité */ }
}
