import { describe, expect, it } from "vitest";
import { AI } from "@/lib/ai/models";

describe("AI.chat", () => {
  it("expose Mistral UE", () => {
    expect(AI.chat.provider).toBe("mistral");
    expect(AI.chat.url).toBe("https://api.eu.mistral.ai/v1/chat/completions");
  });
});
