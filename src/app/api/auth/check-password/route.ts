import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/apiAuth";
import { readJsonBody } from "@/lib/apiJson";
import { isPasswordPwned, PWNED_MESSAGE } from "@/lib/pwnedPassword";
import { rateLimitWithBackoff } from "@/lib/rateLimitAdvanced";

/** Refus des mots de passe fuités pour ceux que le navigateur pose lui-même (profil, réinitialisation, inscription Google). */
export async function POST(req: Request) {
  const { password } = await readJsonBody(req);
  if (typeof password !== "string" || !password || password.length > 128) return NextResponse.json({ error: null });
  const rl = await rateLimitWithBackoff(`check-password:${getClientIp(req)}`, 20, 10 * 60 * 1000);
  if (!rl.allowed) return NextResponse.json({ error: null });
  return NextResponse.json({ error: (await isPasswordPwned(password)) ? PWNED_MESSAGE : null });
}
