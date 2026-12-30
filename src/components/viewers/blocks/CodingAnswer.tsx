"use client";
 
import type { AnswerValue } from "@/types/answers";
import { Sparkles } from "lucide-react";
import type { Page, Block } from "@/components/admin/ExerciseBuilder";
import CodeEditor from "@/components/viewers/CodeEditor";

type CodingAnswerProps = {
  isSubmitted: boolean;
  answer: AnswerValue;
  handleBlockAnswerChange: (blockId: string, value: AnswerValue) => void;
  block: Block;
  /** undefined : question non notée. */
  isCorrect: boolean | undefined;
  exercise: { id?: string; title: string; description?: string | null; content_json: Page[] | null; grading_type?: 'auto' | 'ai' | 'manual'; level?: string; type?: string; difficulty_level?: string; course_id?: string | number | null; courses?: { title?: string; subject?: string; level?: string; } | null; min_score_percent?: number | null; max_attempts?: number | null; time_limit_minutes?: number | null; };
};

export default function CodingAnswer(props: CodingAnswerProps) {
  const { isSubmitted, answer, handleBlockAnswerChange, block, isCorrect, exercise } = props;
  return (
    <div className="relative">
    <CodeEditor
      disabled={isSubmitted}
      value={typeof answer === "string" ? answer : ""}
      onChange={(code) => handleBlockAnswerChange(block.id, code)}
    />
    {isSubmitted && isCorrect !== undefined && (
      <p className={`mt-1 text-sm font-semibold ${isCorrect ? "text-green-600" : "text-red-600"}`}>{isCorrect ? "Réponse juste" : "Réponse à revoir"}</p>
    )}
    {exercise.grading_type === "ai" && !isSubmitted && (
      <div
        className="absolute right-3 bottom-16 text-[var(--greek-blue)]/50 pointer-events-none"
        title="Correction par IA"
      >
        <Sparkles className="w-5 h-5" />
      </div>
    )}
  </div>
  );
}
