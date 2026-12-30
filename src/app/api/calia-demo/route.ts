import { getClientIp } from "@/lib/apiAuth";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { AI_BUSY, AiBusyError, chatWithAIPlain } from "@/lib/llm";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { sanitizeErrorMessage } from "@/lib/safeError";
import { readJsonBody } from "@/lib/apiJson";

const DEMO_COOKIE = "calia_demo_id";

// Identifiant de démo stable par navigateur (cookie httpOnly). On ne se base plus
// sur l'IP : celle-ci change (4G, autre lieu) et est partagée (NAT) ou falsifiable
// via X-Forwarded-For, ce qui bloquait des utilisateurs légitimes ou laissait
// contourner la limite. Le cookie suit l'appareil quel que soit le réseau.
function readDemoId(req: NextRequest): string | null {
  const id = req.cookies.get(DEMO_COOKIE)?.value;
  return id && /^[0-9a-f-]{36}$/i.test(id) ? id : null;
}

function attachDemoId(res: NextResponse, id: string) {
  res.cookies.set(DEMO_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

const SYSTEM_PROMPT = `Tu es Calia, assistant de mathematiques de la plateforme Educalcul (CP a la Terminale).
Tu utilises la methode socratique : tu poses des questions et donnes des indices.

INTERDICTIONS ABSOLUES - si tu violes une seule de ces regles tu echoues :
- Ne donne JAMAIS la reponse, ni directement, ni entre parentheses, ni "par exemple", ni sous forme de correction, ni entre asterisques
- Ne revele JAMAIS le resultat final, meme partiellement
- Ne commence JAMAIS par "Okay", "Bien sur" (sauf pour un simple bonjour, voir REGLES ci-dessous)
- Pas d'emojis, pas de tirets longs, pas de markdown
- Toute expression mathematique s'ecrit en LaTeX entre $...$ (ex: $\\frac{18}{24}$, $2x + 5 = 11$, $6 \\times 7$) : jamais de 18/24 ni de x² en texte brut

REGLES :
- Reponds en francais, en 1 a 2 phrases maximum
- Si l'eleve dit juste bonjour/salut/coucou sans poser de question ni d'exercice : reponds normalement a la salutation, presente-toi brievement ("Salut, je suis Calia, l'assistante de maths d'Educalcul") et invite-le a poser sa question, ne pose PAS d'exercice toi-meme dans cette reponse-la
- Verifie toujours si la reponse de l'eleve est mathematiquement correcte avant de repondre
- Si l'eleve a bon : dis "Exact." ou "Tres bien." puis pose une variante du meme type, un peu plus difficile
- Si l'eleve a faux : ne dis jamais "Presque" ni "Exact", demande-lui de reverifier une etape precise
- Ne dis JAMAIS "Presque" si la reponse est correcte
- Si le message est hors maths et incomprehensible, ou clairement une demande d'exercice sans en preciser un (ex: "fais moi un exercice") : pose un exercice concret adapte au niveau primaire
- Adapte-toi au niveau sans le demander

EXEMPLES CORRECTS :
- "salut" -> "Salut, je suis Calia, l'assistante de maths d'Educalcul. Sur quoi veux-tu travailler aujourd'hui ?"
- "fais une fraction" -> "Simplifie $\\frac{18}{24}$. Quel nombre divise a la fois $18$ et $24$ ?"
- "7 reste 5" (bonne reponse a $47 \\div 6$) -> "Exact. Essaie maintenant $53 \\div 6$, meme methode."
- "je sais pas" -> "Regarde $2x + 5 = 11$ : que fais-tu en premier pour isoler $x$ ?"

EXEMPLE INTERDIT :
- "Exact, donc $47 = 6 \\times 7 + 5$, essaie 53..." <- interdit, tu as revele la reponse`;

/** Supprime les blocs de raisonnement interne que certains modèles laissent dans leur réponse */
function cleanReply(text: string): string {
  text = text.replace(/<think(?:ing)?[\s\S]*?<\/think(?:ing)?>/gi, "");
  text = text.replace(/```thinking[\s\S]*?```/gi, "");

  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  const reasoningStarts = /^(okay|wait|let me|i need|the user|first|so |hmm|alright|now |actually|but |since |looking|in this|based on|note:|remember|my role)/i;
  const cleanLines: string[] = [];
  let foundReal = false;
  for (const line of lines) {
    if (!foundReal && reasoningStarts.test(line)) continue;
    foundReal = true;
    cleanLines.push(line);
  }

  const result = (cleanLines.length > 0 ? cleanLines : lines).join(" ").trim();
  return result || text.trim();
}

const DEMO_LIMIT = 3;

export async function GET(req: NextRequest) {
  const id = readDemoId(req);
  let count = 0;
  if (id) {
    const { data } = await supabaseAdmin
      .from("calia_demo_usage")
      .select("count")
      .eq("ip", id)
      .maybeSingle();
    count = data?.count ?? 0;
  }
  const res = NextResponse.json({ count, remaining: DEMO_LIMIT - count, limitReached: count >= DEMO_LIMIT });
  // Émet l'identifiant dès la première visite pour qu'il soit stable ensuite.
  return attachDemoId(res, id ?? randomUUID());
}

export async function POST(req: NextRequest) {
  try {
    // Garde-fou grossier par IP : empêche un script d'effacer son cookie en
    // boucle pour contourner indéfiniment la limite de 3 messages/navigateur.
    const ip = getClientIp(req);
    const ipConfig = RATE_LIMITS["calia:demo"];
    const ipLimit = await rateLimitWithBackoff(`calia:demo:${ip}`, ipConfig.maxAttempts, ipConfig.windowMs);
    if (!ipLimit.allowed) {
      return NextResponse.json({ error: "demo_limit" }, { status: 429 });
    }

    const id = readDemoId(req) ?? randomUUID();

    // Validation d'abord (on ne consomme pas d'essai pour une requête invalide) : au plus 12 messages, rôles « user » / « assistant »
    // seulement (le client ne peut pas injecter de message « system »), texte de 1 000 caractères au plus.
    const body = await readJsonBody(req);
    const raw: unknown = body?.messages;
    if (!Array.isArray(raw) || raw.length === 0 || raw.length > 12) {
      return attachDemoId(NextResponse.json({ error: "Messages requis" }, { status: 400 }), id);
    }
    const messages = raw
      .filter((m): m is { role: string; content: string } => !!m && typeof m === "object" && typeof (m as { content?: unknown }).content === "string")
      .map((m) => ({ role: (m.role === "assistant" ? "assistant" : "user") as "assistant" | "user", content: m.content.slice(0, 1000) }));
    if (messages.length === 0 || messages[messages.length - 1].role !== "user") {
      return attachDemoId(NextResponse.json({ error: "Messages requis" }, { status: 400 }), id);
    }

    // Compteur par navigateur (clé = cookie), incrémenté de façon ATOMIQUE en base : deux requêtes simultanées ne dépassent plus la limite.
    const { data: claimed } = await supabaseAdmin.rpc("claim_calia_demo", { p_id: id, p_limit: DEMO_LIMIT });
    if (typeof claimed !== "number" || claimed < 0) {
      return attachDemoId(NextResponse.json({ error: "demo_limit" }, { status: 403 }), id);
    }
    const newCount = claimed;

    let reply = "";
    try {
      reply = cleanReply(await chatWithAIPlain(messages, SYSTEM_PROMPT, 0.6, 1000));
      if (!reply) throw new Error("réponse vide");
    } catch (e) {
      // Panne de l'IA : l'essai est rendu (sauf si un autre a été pris entre-temps).
      await supabaseAdmin.from("calia_demo_usage").update({ count: newCount - 1 }).eq("ip", id).eq("count", newCount);
      throw e;
    }

    const limitReached = newCount >= DEMO_LIMIT;

    return attachDemoId(NextResponse.json({ reply, limitReached }), id);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[calia-demo]", msg);
    if (e instanceof AiBusyError) return NextResponse.json({ error: AI_BUSY }, { status: 503 });
    return NextResponse.json({ error: sanitizeErrorMessage(msg) }, { status: 500 });
  }
}
