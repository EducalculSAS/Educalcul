"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { checkAnswer } from "@/lib/mentalMath/check";
import { drawQuestion } from "@/lib/mentalMath/draw";
import type { Difficulty, Skill } from "@/lib/mentalMath/kinds";
import type { Question } from "@/lib/mentalMath/base";
import type { PolyVerdict } from "@/lib/mentalMath/polynomial";

export const CHRONO_SECONDS = 60;

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

function readBest(key: string): number {
  try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
}
function saveBest(key: string, value: number) {
  if (value <= readBest(key)) return;
  try { localStorage.setItem(key, String(value)); } catch { /* stockage refusé : pas de record gardé */ }
  listeners.forEach((l) => l());
}

const START = { question: null as Question | null, verdict: null as PolyVerdict | null, score: 0, total: 0, streak: 0, endsAt: 0, round: 0 };

/** Une série de questions : score, suite de bonnes réponses, record gardé sur l'appareil, minute de chrono. */
export function useSession(skill: Skill, level: string, difficulty: Difficulty, chrono: boolean) {
  const [state, setState] = useState(START);
  const [now, setNow] = useState(0);
  // Les questions déjà posées, gardées d'une partie à l'autre : « Rejouer » n'en redonne pas.
  const seen = useRef(new Set<string>());
  const key = `calcul-mental:${level}:${skill.id}:${difficulty}:${chrono ? "chrono" : "serie"}`;
  const best = useSyncExternalStore(subscribe, () => readBest(key), () => 0);

  const timeLeft = state.endsAt ? Math.max(0, Math.ceil((state.endsAt - now) / 1000)) : CHRONO_SECONDS;
  const over = chrono && !!state.question && timeLeft === 0;

  const start = () => {
    const t = Date.now();
    setNow(t);
    setState({ ...START, question: drawQuestion(skill, difficulty, seen.current), endsAt: chrono ? t + CHRONO_SECONDS * 1000 : 0 });
  };
  const reset = () => setState(START);
  const next = useCallback(() => {
    // Tiré hors de la mise à jour : React peut la jouer deux fois.
    const question = drawQuestion(skill, difficulty, seen.current);
    setState((s) => ({ ...s, verdict: null, round: s.round + 1, question }));
  }, [skill, difficulty]);

  const submit = (answer: string) => {
    const { question, verdict } = state;
    if (!question || over || !answer.trim() || verdict === "right" || verdict === "wrong") return;
    const result = checkAnswer(question, answer);
    if (result === "form" || result === "unreadable") return setState({ ...state, verdict: result });
    const right = result === "right";
    const score = state.score + (right ? 1 : 0);
    const streak = right ? state.streak + 1 : 0;
    saveBest(key, chrono ? score : streak);
    setState({ ...state, verdict: result, score, total: state.total + 1, streak });
  };

  const running = chrono && !!state.question && !over;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (state.verdict !== "right") return;
    const timer = setTimeout(next, 700);
    return () => clearTimeout(timer);
  }, [state.verdict, state.total, next]);

  return { ...state, best, timeLeft, over, start, reset, next, submit };
}
