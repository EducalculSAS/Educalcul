import { getClientIp } from "@/lib/apiAuth";
import { readJsonBody } from "@/lib/apiJson";
import { NextResponse } from "next/server";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { runAfterResponse } from "@/lib/background";
import { sendPasswordReset } from "@/lib/passwordReset";

/** « Mot de passe oublié » : adresse e-mail, ou pseudo d'élève (le lien part alors chez son parent s'il n'a pas d'adresse). */
export async function POST(req: Request) {
  try {
    const { email } = await readJsonBody(req);
    if (!email || typeof email !== "string" || email.length > 254) {
      return NextResponse.json({ error: "Saisissez une adresse e-mail ou un pseudo." }, { status: 400 });
    }
    const typed = email.trim();
    const byEmail = typed.includes("@");
    const entered = byEmail ? typed.toLowerCase() : typed;

    // Deux limites (par IP et par compte visé) contre l'envoi en rafale.
    const cfg = RATE_LIMITS["auth:forgot-password"];
    const rlIp = await rateLimitWithBackoff(`forgot:ip:${getClientIp(req)}`, cfg.maxAttempts, cfg.windowMs);
    const rlTarget = await rateLimitWithBackoff(`forgot:email:${entered.toLowerCase()}`, cfg.maxAttempts, cfg.windowMs);
    // Réponse neutre : on ne révèle rien, on n'envoie simplement pas.
    if (!rlIp.allowed || !rlTarget.allowed) return NextResponse.json({ success: true });

    if (!byEmail) {
      // Après la réponse : ni le message ni sa durée ne disent si le pseudo existe.
      runAfterResponse(sendPasswordReset(entered).catch((e) => console.error("[forgot-password] pseudo :", e)));
    } else if (!(await sendPasswordReset(entered))) {
      return NextResponse.json({ error: "Impossible d'envoyer l'email pour le moment. Réessayez dans quelques instants." }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("[forgot-password] unexpected error:", e instanceof Error ? e.message : "unknown");
    return NextResponse.json({ success: true });
  }
}
