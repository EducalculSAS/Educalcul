import { NextResponse } from "next/server";
import { getChildPrefs, isQuietNow } from "@/lib/studentStats";

const MESSAGE = "C'est l'heure du repos : tu pourras reprendre après la plage choisie par tes parents.";

/** Refus d'une activité élève pendant la plage de repos (l'écran seul se contournait), sinon null. */
export async function quietResponse(me: { id: number; role: string }): Promise<NextResponse | null> {
  if (me.role !== "child" || !isQuietNow(await getChildPrefs(me.id))) return null;
  // `blocked` et `reason` : la forme lue par la discussion avec Calia.
  return NextResponse.json({ error: MESSAGE, message: null, blocked: true, reason: MESSAGE }, { status: 403 });
}
