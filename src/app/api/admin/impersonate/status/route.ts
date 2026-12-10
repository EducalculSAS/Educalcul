import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { IMPERSONATION_COOKIE_NAME } from "@/lib/impersonationCookie";

/** Lu par ImpersonationBanner sur chaque page pour savoir s'il faut
 * s'afficher — le cookie httpOnly n'étant pas lisible en JS, c'est cette
 * route qui traduit sa présence en état affichable. */
export async function GET() {
  try {
    const store = await cookies();
    const id = store.get(IMPERSONATION_COOKIE_NAME)?.value;
    // Pas de témoin d'usurpation : l'appelant n'a rien à apprendre ici (la bannière n'interroge cette route qu'avec le témoin).
    if (!id) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });

    const { data } = await supabaseAdmin
      .from("impersonation_sessions")
      .select("target_id, target_name, return_to")
      .eq("id", id)
      .maybeSingle();

    if (!data) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });

    return Response.json({
      active: true,
      targetId: data.target_id,
      targetName: data.target_name,
      returnTo: data.return_to,
    });
  } catch (err: unknown) {
    return Response.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
