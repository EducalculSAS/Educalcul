import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { readExercisePhoto } from "@/lib/ai/exerciseFromPhoto";
import { requireRole } from "@/lib/apiAuth";
import { normalizeLevelValue } from "@/lib/constants";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { errMessage } from "@/lib/safeError";

export const maxDuration = 120;

const bodySchema = z.object({
  image: z.string().max(4_300_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
  mode: z.enum(["copy", "variant"]),
  level: z.string().optional(),
});

/** Lit la photo d'un exercice et renvoie son contenu. Rien n'est enregistré ici : l'admin relit d'abord. */
export async function POST(request: Request) {
  const admin = await requireRole(request, ["admin"]);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limit = RATE_LIMITS["ai:admin"];
  const rl = await rateLimitWithBackoff(`ai:admin:${admin.authId}`, limit.maxAttempts, limit.windowMs);
  if (!rl.allowed) return NextResponse.json({ error: "Trop de photos lues, réessayez dans quelques minutes." }, { status: 429 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Image requise (JPEG, PNG ou WebP, 3 Mo maximum)." }, { status: 400 });

  const [head, data] = body.data.image.split(",");
  const mediaType = head.slice(5, head.indexOf(";")) as "image/jpeg" | "image/png" | "image/webp";
  const level = body.data.level ? (normalizeLevelValue(body.data.level) ?? undefined) : undefined;
  try {
    return NextResponse.json(await readExercisePhoto({ mediaType, data }, body.data.mode, level));
  } catch (error) {
    console.error("Exercice depuis une photo :", error);
    if (error instanceof Anthropic.RateLimitError) return NextResponse.json({ error: "L'IA est très demandée, réessayez dans une minute." }, { status: 429 });
    if (error instanceof Anthropic.AuthenticationError) return NextResponse.json({ error: "La clé Anthropic est refusée : à vérifier dans Vercel (ANTHROPIC_API_KEY)." }, { status: 502 });
    if (error instanceof Anthropic.AnthropicError) return NextResponse.json({ error: "L'IA n'a pas répondu correctement, réessayez." }, { status: 502 });
    return NextResponse.json({ error: errMessage(error) }, { status: 422 });
  }
}
