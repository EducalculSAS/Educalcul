import { NextResponse } from "next/server";
import { getSiteSeason } from "@/lib/siteSeason";

/** Thème du site et dates du mode « Automatique » : sert à garder une page ouverte à jour. Public : aucune donnée personnelle. */
export async function GET() {
  return NextResponse.json(await getSiteSeason(), {
    headers: { "Cache-Control": "public, max-age=10, s-maxage=10, stale-while-revalidate=60" },
  });
}
