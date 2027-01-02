import type { Question, Rand } from "./base";
import { makeQuestion, type Difficulty, type Skill } from "./kinds";

/** « 3 × 4 » et « 4 × 3 » sont la même question. */
export function questionKey({ ask, prompt }: Pick<Question, "ask" | "prompt">) {
  const pair = /^(\S+) ([+×]) (\S+)$/.exec(prompt);
  return `${ask}|${pair ? [pair[1], pair[3]].sort().join(pair[2]) : prompt}`;
}

/** Une question pas encore posée. Quand le niveau choisi est épuisé (6 en CP facile), on puise dans le suivant ; quand
 * tout a été vu, on repart, sans redonner la dernière. `seen` garde l'ordre des tirages. */
export function drawQuestion(skill: Pick<Skill, "kind" | "min" | "max">, difficulty: Difficulty, seen: Set<string>, rand: Rand = Math.random): Question {
  const last = [...seen].pop();
  for (let level = difficulty; level <= 3; level++) {
    for (let i = 0; i < 60; i++) {
      const question = makeQuestion(skill, level as Difficulty, rand);
      const key = questionKey(question);
      if (seen.has(key)) continue;
      seen.add(key);
      return question;
    }
  }
  seen.clear();
  if (last) seen.add(last);
  let question = makeQuestion(skill, difficulty, rand);
  for (let i = 0; i < 60 && questionKey(question) === last; i++) question = makeQuestion(skill, difficulty, rand);
  seen.add(questionKey(question));
  return question;
}
