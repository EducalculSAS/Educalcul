import type { Block } from "@/components/admin/ExerciseBuilder";
import type { ExerciseViewerProps } from "@/components/viewers/ExerciseViewer";
import type { AnswerMap } from "@/types/answers";
import { useInlineVerify } from "@/components/viewers/useInlineVerify";

/** Correction immédiate des blocs « réponse libre » d'un exercice (logique commune : useInlineVerify). */
export function useInlineTextVerify(exercise: ExerciseViewerProps["exercise"], answers: AnswerMap) {
  const { inlineText, setInlineText, verify } = useInlineVerify<string>();

  const verifyTextBlock = (block: Block) => {
    const studentAnswer = answers[block.id];
    return verify(block.id, studentAnswer, () => {
      const exerciseId = exercise.id || "preview";
      // Démo publique (page Offres) : correction de démonstration, sans compte.
      return exerciseId === "demo"
        ? fetch("/api/demo/grade", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind: "exercise", items: [{ block_id: block.id, answer: studentAnswer }] }),
          }).then(async (r) => new Response(JSON.stringify((await r.json())?.results?.[0] ?? { is_correct: false, feedback: "Correction indisponible, réessaie." }), { status: r.status }))
        : fetch(`/api/child/exercises/${exerciseId}/grade`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              block_id: block.id,
              retry: true,
              block,
              grading_type: exercise.grading_type,
              answer: studentAnswer,
              question: block.content,
              correctAnswer: block.correctAnswer,
              explanation: block.explanation,
              level: exercise.level || "6eme",
              points: block.points,
            }),
          });
    });
  };

  return { inlineText, setInlineText, verifyTextBlock };
}
