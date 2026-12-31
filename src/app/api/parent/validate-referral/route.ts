import { getClientIp } from "@/lib/apiAuth";
import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { codeBenefit, codeProblem } from "@/lib/referralCode";

// Route publique intentionnellement (un visiteur pas encore inscrit doit
// pouvoir vérifier un code de parrainage avant de créer son compte) — le
// rate limit protège contre le brute-force de codes plutôt qu'une auth qui
// casserait ce flux.
export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const cfg = RATE_LIMITS["auth:resolve-username"];
    const rl = await rateLimitWithBackoff(`referral:validate:${ip}`, cfg.maxAttempts, cfg.windowMs);
    if (!rl.allowed) {
      return NextResponse.json({ valid: false, error: "Trop de tentatives, réessayez dans quelques instants." });
    }

    const { code } = await req.json();
    if (!code) return NextResponse.json({ valid: false, error: "Code manquant" });

    const { data, error } = await supabaseAdmin
      .from("referral_codes")
      .select("code, valid_until, max_uses, current_uses, discount_type, discount_value, owner_user_id")
      .eq("code", code.trim().toUpperCase())
      .eq("is_active", true)
      .single();

    if (error || !data) return NextResponse.json({ valid: false, error: "Code invalide ou expiré" });
    const problem = codeProblem(data);
    if (problem) return NextResponse.json({ valid: false, error: problem });

    return NextResponse.json({ valid: true, code: data.code, benefit: codeBenefit(data) });
  } catch (err: unknown) {
    return NextResponse.json({ valid: false, error: sanitizeErrorMessage(errMessage(err)) });
  }
}
