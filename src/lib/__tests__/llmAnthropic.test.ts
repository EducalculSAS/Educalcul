import { describe, expect, it } from "vitest";
import { generationConfig } from "@/lib/ai/models";
import { effortFor, maxTokensFor, toAnthropicRequest } from "@/lib/llmAnthropic";
import { stripPartMention } from "@/lib/ai/statementLeaks";
import { mathToReadableText } from "@/lib/ai/structuredMath";

describe("generationConfig", () => {
  it("reste désactivé sans clé", () => {
    expect(generationConfig({})).toBeNull();
    expect(generationConfig({ ANTHROPIC_API_KEY: "  " })).toBeNull();
  });
  it("prend Haiku 5.5 et l'effort élevé par défaut", () => {
    expect(generationConfig({ ANTHROPIC_API_KEY: "k" })).toEqual({ key: "k", model: "claude-haiku-5-5", effort: "high", advisorModel: "" });
  });
  it("ignore un effort inconnu", () => {
    expect(generationConfig({ ANTHROPIC_API_KEY: "k", ANTHROPIC_EFFORT: "turbo" })?.effort).toBe("high");
    expect(generationConfig({ ANTHROPIC_API_KEY: "k", ANTHROPIC_EFFORT: "max" })?.effort).toBe("max");
  });
});

describe("effortFor / maxTokensFor", () => {
  it("baisse l'effort des petits appels et le relève pour le raisonnement", () => {
    expect(effortFor(2_500, false, "high")).toBe("low");
    expect(effortFor(7_000, false, "high")).toBe("high");
    expect(effortFor(2_500, true, "medium")).toBe("high");
  });
  it("garde la place de la réflexion en plus de la réponse", () => {
    expect(maxTokensFor(7_000, "high")).toBe(27_000);
    expect(maxTokensFor(2_500, "low")).toBe(6_500);
    expect(maxTokensFor(100_000, "max")).toBe(64_000);
  });
});

describe("toAnthropicRequest", () => {
  it("réunit les consignes système dans un bloc mis en cache", () => {
    const req = toAnthropicRequest([
      { role: "system", content: "Règles" },
      { role: "system", content: "Contrat" },
      { role: "user", content: "Génère" },
    ]);
    expect(req.system).toEqual([{ type: "text", text: "Règles\n\nContrat", cache_control: { type: "ephemeral" } }]);
    expect(req.messages).toEqual([{ role: "user", content: "Génère" }]);
  });
  it("convertit les images en blocs base64 et ouvre toujours par un message utilisateur", () => {
    const req = toAnthropicRequest([
      { role: "assistant", content: "ok" },
      { role: "user", content: [{ type: "text", text: "Lis" }, { type: "image_url", image_url: "data:image/png;base64,QUJD" }] },
    ]);
    expect(req.messages[0].role).toBe("user");
    expect(req.messages[2]).toEqual({
      role: "user",
      content: [
        { type: "text", text: "Lis" },
        { type: "image", source: { type: "base64", media_type: "image/png", data: "QUJD" } },
      ],
    });
  });
});

describe("stripPartMention", () => {
  it("retire la mention de partie en tête de description", () => {
    expect(stripPartMention("Partie 1 sur 2: développer k(a+b).")).toBe("Développer k(a+b).");
    expect(stripPartMention("Première partie d'un exercice de quatre questions. L'élève développe.")).toBe("L'élève développe.");
    expect(stripPartMention("Exercice sur les triangles.")).toBe("Exercice sur les triangles.");
  });
});

describe("mathToReadableText", () => {
  it("garde une réponse lisible : racines, ≈, virgule décimale et degrés", () => {
    expect(mathToReadableText("BC = \\sqrt{74} \\approx 8{,}6")).toBe("BC = √74 ≈ 8,6");
    expect(mathToReadableText("\\frac{2{,}4\\times 5}{6}")).toBe("2,4 x 5/6");
    expect(mathToReadableText("30^{\\circ}")).toBe("30°");
  });
});
