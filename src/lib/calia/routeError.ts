import { NextResponse } from "next/server";
import { AI_BUSY, AiBusyError } from "@/lib/llm";

/** Erreur d'une route Calia : détail dans les journaux seulement, jamais renvoyé au navigateur. */
export function caliaError(tag: string, err: unknown) {
  console.error(`[calia/${tag}]`, err instanceof Error ? err.message : String(err));
  if (err instanceof AiBusyError) return NextResponse.json({ error: AI_BUSY }, { status: 503 });
  return NextResponse.json({ error: "Calia n'a pas pu répondre. Réessaie." }, { status: 500 });
}
