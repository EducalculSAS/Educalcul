import { describe, expect, it } from "vitest";
import { eventFromDraft } from "@/components/calendar/calendarUtils";

const draft = { title: "Contrôle", description: "", event_type: "controle", start_date: "2026-03-02", end_date: null, start_time: null, end_time: null, visible_to_child: true };

describe("événement affiché avant la réponse du serveur", () => {
  it("un nouvel événement est provisoire et non modifiable", () => {
    expect(eventFromDraft(draft, 7, null, "tmp-1")).toMatchObject({ id: "tmp-1", owner_id: 7, isVirtual: true, title: "Contrôle" });
  });

  it("une modification garde l'identifiant et l'état « fait »", () => {
    const before = { ...draft, id: "12", title: "Ancien", completed_at: "2026-03-01T10:00:00Z" };
    expect(eventFromDraft(draft, 7, before, "tmp-2")).toMatchObject({ id: "12", title: "Contrôle", completed_at: before.completed_at });
  });
});
