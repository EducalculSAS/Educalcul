"use client";
 
import GlassChoice, { type GlassTone } from "@/components/ui/GlassChoice";
import type { AnswerValue } from "@/types/answers";
import { renderLatexInHTML } from "@/lib/katexLoader";
import { type Block } from "@/components/admin/ExerciseBuilder";
import { type RevealInfo } from "@/components/viewers/ExerciseViewer";

type ClickErrorAnswerProps = {
  block: Block;
  answer: AnswerValue;
  isSubmitted: boolean;
  revealed: Record<string, RevealInfo>;
  handleBlockAnswerChange: (blockId: string, value: AnswerValue) => void;
};

export default function ClickErrorAnswer(props: ClickErrorAnswerProps) {
  const { block, answer, isSubmitted, revealed, handleBlockAnswerChange } = props;
  return (
    <div className="space-y-2">
    {(block.steps || []).map((step, i) => {
      const selected = answer === i;
      let tone: GlassTone = selected ? "on" : "idle";
      if (isSubmitted) {
        const correctIdx = parseInt(String(revealed[block.id]?.correctAnswer ?? ""), 10);
        tone = i === correctIdx ? "right" : selected ? "wrong" : "dim";
      }
      return (
        <GlassChoice
          key={i}
          disabled={isSubmitted}
          onClick={() => handleBlockAnswerChange(block.id, i)} tone={tone} shape="row" aria-pressed={selected} className="w-full px-4 py-3 text-sm font-mono">
          <span dangerouslySetInnerHTML={{ __html: renderLatexInHTML(step) }} />
        </GlassChoice>
      );
    })}
  </div>
  );
}
