import { describe, expect, it } from "vitest";
import { parseSandbox } from "./parseSandbox";

describe("parseSandbox", () => {
  it("retrouve le code, le langage et la légende d'une figure de cours", () => {
    const run = '<textarea class="algo-sandbox-code" spellcheck="false" >if a &lt; 2:\n    print(&quot;ok&quot;)</textarea><div class="algo-sandbox-toolbar"><button>Exécuter</button></div><figcaption>Test</figcaption>';
    expect(parseSandbox(run)).toEqual({ code: 'if a < 2:\n    print("ok")', language: "python", readOnly: false, caption: "Test" });
    const read = '<textarea class="algo-sandbox-code" readonly>S ← 0</textarea><div><span class="algo-sandbox-readonly">(pseudo, lecture seule)</span></div>';
    expect(parseSandbox(read)).toMatchObject({ language: "algo", readOnly: true });
  });
});
