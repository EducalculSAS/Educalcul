import { describe, expect, it } from "vitest";
import { attemptDetail, reviewProgress } from "@/lib/reviewProgress";

const history = [{ score: 3, detail: { answers: { a: "1" } } }];

describe("copie montrée par la page Correction", () => {
  it("un essai recommencé et non fini ne remplace pas le dernier essai terminé", () => {
    expect(reviewProgress({ status: "in_progress", progress_json: { answers: {} }, attempts_history: history })).toEqual({ answers: { a: "1" }, score: 3 });
  });
  it("essai terminé : la copie enregistrée", () => {
    expect(reviewProgress({ status: "completed", progress_json: { score: 5 }, attempts_history: history })).toEqual({ score: 5 });
  });
  it("sans historique détaillé : la copie enregistrée, ou rien", () => {
    expect(reviewProgress({ status: "in_progress", progress_json: { score: 1 }, attempts_history: [] })).toEqual({ score: 1 });
    expect(reviewProgress(null)).toBeNull();
  });
  it("détail reçu du lecteur : objet de taille raisonnable seulement", () => {
    expect(attemptDetail({ answers: {} })).toEqual({ answers: {} });
    expect(attemptDetail("x")).toBeNull();
    expect(attemptDetail({ x: "a".repeat(200_000) })).toBeNull();
  });
});
