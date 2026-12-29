import { useState } from "react";
import type { InlineTextState } from "@/components/viewers/blocks/inlineText";
import { fetchMiniComment } from "@/lib/miniComment";

/**
 * Correction immédiate d'une réponse libre, commune aux exercices et aux quiz :
 * vérifier tout de suite, réessayer, et révéler la réponse après 2 échecs.
 * Une erreur serveur n'est jamais comptée comme une mauvaise réponse.
 * Une fois résolu (correct ou révélé), la validation finale réutilise ce verdict
 * au lieu de rappeler l'IA.
 * `key` identifie le bloc (exercice) ou la question (quiz) ; `send` envoie la
 * requête de correction propre à chaque lecteur.
 */
/** Verdicts à garder d'une visite à l'autre : ni correction en cours, ni panne. */
export function settledVerdicts<K extends string | number>(all: Record<K, InlineTextState>) {
  return Object.fromEntries(Object.entries<InlineTextState>(all).filter(([, s]) => s.status !== "grading" && s.status !== "unavailable")) as Record<K, InlineTextState>;
}

export function useInlineVerify<K extends string | number>() {
  const [inlineText, setInlineText] = useState<Record<K, InlineTextState>>({} as Record<K, InlineTextState>);

  const set = (key: K, state: InlineTextState) => setInlineText((prev) => ({ ...prev, [key]: state }));

  const verify = async (key: K, studentAnswer: unknown, send: () => Promise<Response>) => {
    if (!studentAnswer) return;
    const attemptsSoFar = inlineText[key]?.attempts || 0;
    set(key, { attempts: attemptsSoFar, status: "grading" });
    try {
      const res = await send();
      // Erreur serveur ou session expirée : ce n'est PAS une mauvaise réponse, l'essai n'est pas compté.
      if (!res.ok) {
        set(key, {
          attempts: attemptsSoFar,
          status: "unavailable",
          feedback: res.status === 401
            ? "Ta connexion a expiré : recharge la page pour continuer (tes réponses restent affichées)."
            : "Correction indisponible pour le moment. Réessaie dans quelques secondes.",
        });
        return;
      }
      const data = await res.json();
      if (data.unavailable) {
        set(key, { attempts: attemptsSoFar, status: "unavailable", feedback: data.feedback });
        return;
      }
      if (data.is_correct) {
        set(key, {
          attempts: attemptsSoFar + 1,
          status: "correct",
          feedback: data.feedback,
          resolvedScore: data.score,
          resolvedCorrect: true,
        });
        return;
      }
      const attempts = attemptsSoFar + 1;
      if (attempts >= 2) {
        // 2 échecs d'affilée : on propose directement la réponse. Elle vient de
        // data.reveal (le client n'a jamais correctAnswer avant d'avoir soumis).
        set(key, {
          attempts,
          status: "revealed",
          feedback: data.feedback,
          resolvedScore: 0,
          resolvedCorrect: false,
          revealedAnswer: typeof data.reveal?.correctAnswer === "string" ? data.reveal.correctAnswer : undefined,
        });
      } else {
        set(key, { attempts, status: "wrong", feedback: data.feedback });
      }
      // Verdict et réponse de base déjà affichés : le mini commentaire de l'IA arrive juste après, quand il y en a un.
      void fetchMiniComment(data.comment_token).then((comment) => {
        if (!comment) return;
        setInlineText((prev) => {
          const cur = prev[key];
          return cur && cur.attempts === attempts && (cur.status === "wrong" || cur.status === "revealed") ? { ...prev, [key]: { ...cur, feedback: comment } } : prev;
        });
      });
    } catch {
      set(key, { attempts: attemptsSoFar, status: "unavailable", feedback: "Correction indisponible, réessaie." });
    }
  };

  return { inlineText, setInlineText, verify };
}
