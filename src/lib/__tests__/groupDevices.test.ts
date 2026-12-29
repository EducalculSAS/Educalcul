import { describe, expect, it } from "vitest";
import { groupDevices } from "@/lib/groupDevices";

const row = (id: string, label: string, is_current = false) => ({ id, label, is_current });

describe("groupDevices", () => {
  it("une ligne par appareil et navigateur, sans déconnecter l'appareil en cours", () => {
    const [mac, phone, ...rest] = groupDevices([row("1", "Mac • Safari", true), row("2", "iPhone • Safari"), row("3", "Mac • Safari")]);
    expect(rest).toEqual([]);
    expect(mac).toMatchObject({ id: "1", is_current: true, ids: ["1", "3"], otherIds: ["3"] });
    expect(phone.otherIds).toEqual(["2"]);
  });
});
