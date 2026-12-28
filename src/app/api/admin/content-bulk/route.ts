import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/apiAuth";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { publishRefusal } from "@/lib/contentIntegrity";
import { deleteItems, publishProblems, readItems, updateItems } from "@/lib/contentItems";
import { BULK_MAX } from "@/lib/contentSummary";

const ID = z.coerce.number().int().positive();
const base = { type: z.enum(["course", "exercise", "quiz"]), ids: z.array(ID).min(1).max(BULK_MAX) };
const schema = z.discriminatedUnion("action", [
  z.object({ ...base, action: z.literal("move"), folderId: ID.nullable() }),
  z.object({ ...base, action: z.enum(["draft", "publish", "delete"]) }),
]);

/** Une action sur plusieurs contenus cochés : { type, ids, action, folderId? }. */
export async function POST(request: Request) {
  try {
    const admin = await requireRole(request, ["admin"]);
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
    const body = parsed.data;

    if (body.action === "delete") {
      await deleteItems(body.type, body.ids, admin.id, request);
    } else if (body.action === "move") {
      await updateItems(body.type, body.ids, { folderId: body.folderId }, admin.id, request);
    } else {
      // Tout ou rien : un seul élément impubliable bloque la publication du lot, avec son nom.
      if (body.action === "publish" && body.type !== "course") {
        for (const row of await readItems(body.type, "id", body.ids, true)) {
          const problems = publishProblems(body.type, row.content_json);
          if (problems.length) {
            return NextResponse.json({ error: `« ${row.title ?? "Sans titre"} » : ${publishRefusal(problems)}` }, { status: 400 });
          }
        }
      }
      await updateItems(body.type, body.ids, { status: body.action === "publish" ? "published" : "draft" }, admin.id, request);
    }
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[content-bulk]", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
