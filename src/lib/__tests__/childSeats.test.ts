import { describe, expect, it } from "vitest";
import { computeSeats, seatChoiceError, type SeatInput } from "@/lib/access/childSeats";

const solo: SeatInput = { childIds: [1, 2, 3], max: 1, paid: true, kept: [], locked: false };

describe("enfants en trop", () => {
  it("personne n'est bloqué tant que la formule comprend tout le monde", () => {
    expect(computeSeats({ ...solo, max: 5 }).blocked).toEqual([]);
    expect(computeSeats({ ...solo, max: -1 }).blocked).toEqual([]);
  });
  it("Solo sans choix : tous bloqués", () => {
    expect(computeSeats(solo)).toEqual({ blocked: [1, 2, 3], needsChoice: true, canChange: false });
  });
  it("Solo : le choix est définitif", () => {
    const done = { ...solo, kept: [2], locked: true };
    expect(computeSeats(done)).toEqual({ blocked: [1, 3], needsChoice: false, canChange: false });
    expect(seatChoiceError(done, [1])).not.toBeNull();
  });
  it("gratuit : le choix reste modifiable, et ne vaut pas pour une formule payante", () => {
    const free = { ...solo, paid: false, kept: [2] };
    expect(computeSeats(free).canChange).toBe(true);
    expect(seatChoiceError(free, [3])).toBeNull();
    expect(computeSeats({ ...free, paid: true }).needsChoice).toBe(true);
  });
  it("un choix fait en Solo reste bloqué après une carte refusée", () => {
    expect(seatChoiceError({ ...solo, paid: false, kept: [2], locked: true }, [3])).not.toBeNull();
  });
  it("enfant choisi supprimé : le parent choisit de nouveau", () => {
    expect(computeSeats({ ...solo, kept: [9], locked: true }).needsChoice).toBe(true);
  });
  it("refuse un enfant d'une autre famille ou un mauvais nombre", () => {
    expect(seatChoiceError(solo, [9])).not.toBeNull();
    expect(seatChoiceError(solo, [1, 2])).not.toBeNull();
    expect(seatChoiceError(solo, [1])).toBeNull();
  });
});
