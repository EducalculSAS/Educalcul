import { describe, expect, it } from "vitest";
import { AI, configuredBackups, generationConfig } from "@/lib/ai/models";

describe("generationConfig", () => {
  it("est nul sans clé", () => {
    expect(generationConfig({})).toBeNull();
    expect(generationConfig({ ANTHROPIC_API_KEY: "  " })).toBeNull();
  });
  it("applique les défauts puis les surcharges", () => {
    expect(AI.generation.defaultModel).toBe("claude-haiku-5-5");
    expect(generationConfig({ ANTHROPIC_API_KEY: "k" })).toEqual({ key: "k", model: "claude-haiku-5-5", effort: "high", advisorModel: "" });
    expect(generationConfig({ ANTHROPIC_API_KEY: "k", ANTHROPIC_MODEL: "m", ANTHROPIC_EFFORT: "max", ANTHROPIC_ADVISOR_MODEL: "a" })).toEqual({ key: "k", model: "m", effort: "max", advisorModel: "a" });
  });
});

describe("configuredBackups", () => {
  it("ne garde que les fournisseurs avec clé", () => {
    expect(configuredBackups({})).toEqual([]);
    const list = configuredBackups({ GROQ_API_KEY: "k", CEREBRAS_API_KEY: " " });
    expect(list.map((p) => p.id)).toEqual(["groq"]);
    expect(list[0].model).toBe("openai/gpt-oss-120b");
  });
  it("garde l'ordre Cerebras puis Groq et accepte les surcharges", () => {
    const list = configuredBackups({ GROQ_API_KEY: "g", CEREBRAS_API_KEY: "c", CEREBRAS_MODEL: "x" });
    expect(list.map((p) => [p.id, p.model])).toEqual([["cerebras", "x"], ["groq", "openai/gpt-oss-120b"]]);
    expect(configuredBackups({ CEREBRAS_API_KEY: "c" })[0].model).toBe("gpt-oss-120b");
  });
});

describe("AI.chat", () => {
  it("expose Mistral UE", () => {
    expect(AI.chat.provider).toBe("mistral");
    expect(AI.chat.url).toBe("https://api.eu.mistral.ai/v1/chat/completions");
    expect(AI.chat.ocrUrl).toBe("https://api.eu.mistral.ai/v1/ocr");
  });
});
