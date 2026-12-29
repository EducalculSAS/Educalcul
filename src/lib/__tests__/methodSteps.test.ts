import { expect, it } from "vitest";
import { formatMethodBlocks } from "@/lib/methodSteps";

const block = (body: string, title = "Méthode") => `<blockquote class="course-callout course-callout-note"><strong>${title}</strong>${body}</blockquote>`;
const steps = (html: string) => [...html.matchAll(/<span class="method-step">([\s\S]*?)<\/span>/g)].map((m) => m[1]);

it("une ligne par étape, et la couleur de la méthode", () => {
  const out = formatMethodBlocks(block("<p>1. Choisir $x$. 2. Calculer 3.5 + 1 = 4. 5 et 4 - 2 = 2. 3. Conclure le 12.05.2024.</p>"));
  expect(out).toContain("course-callout-method");
  expect(steps(out)).toEqual(["1. Choisir $x$.", "2. Calculer 3.5 + 1 = 4. 5 et 4 - 2 = 2.", "3. Conclure le 12.05.2024."]);
  expect(steps(formatMethodBlocks(block("<p>1) Lire. 2) `a. 2. b` écrire.</p>")))).toEqual(["1) Lire.", "2) `a. 2. b` écrire."]);
});

it("ne découpe ni un « 1. » isolé, ni les nombres, ni les autres encadrés", () => {
  for (const body of ["<p>On obtient 1. Ensuite 3,5 puis $1. 2. 3$.</p>", "<p>Chapitre 1. Fin.</p>"]) expect(steps(formatMethodBlocks(block(body)))).toEqual([]);
  const other = block("<p>1. A. 2. B.</p>", "À retenir");
  expect(formatMethodBlocks(other)).toBe(other);
});
