import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";

const db = new FakeDb();
const audits: { details: unknown }[] = [];

vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t) } }));
vi.mock("@/lib/apiAuth", () => ({ requireRole: async () => ({ id: 1 }) }));
vi.mock("@/lib/auditLog", () => ({ AuditAction: {}, auditLog: async (a: { details: unknown }) => { audits.push(a); } }));

const AT = "2026-05-02T00:00:00.000Z";
const empty = async (query: string) => (await import("@/app/api/admin/trash/route")).DELETE(new Request(`http://localhost/x?${query}`, { method: "DELETE" }));

beforeEach(() => {
  audits.length = 0;
  db.tables = {
    trash_items: [
      { id: "a", kind: "exercise", deleted_at: "2026-05-01T00:00:00.000Z" },
      { id: "b", kind: "exercise_folder", deleted_at: "2026-05-01T00:00:00.000Z" },
      { id: "c", kind: "exercise", deleted_at: "2026-05-03T00:00:00.000Z" },
      { id: "d", kind: "course", deleted_at: "2026-05-01T00:00:00.000Z" },
    ],
  };
});

describe("« Supprimer tout » de la corbeille", () => {
  it("n'efface que la rubrique, et seulement ce qui y était à la date confirmée", async () => {
    const res = await empty(`area=exercises&all=1&before=${AT}`);
    expect(await res.json()).toEqual({ success: true, deleted: 2 });
    expect(db.rows("trash_items").map((r) => r.id)).toEqual(["c", "d"]);
    expect(audits).toMatchObject([{ details: { deleted: 2 } }]);
  });

  it("refuse sans date", async () => {
    expect((await empty("area=exercises&all=1")).status).toBe(400);
    expect(db.rows("trash_items")).toHaveLength(4);
  });
});
