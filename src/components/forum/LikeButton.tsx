import { Heart } from "lucide-react";
import GlassChoice from "@/components/ui/GlassChoice";

export default function LikeButton({ liked, count, onClick, small = false }: { liked: boolean; count: number; onClick: () => void; small?: boolean }) {
  return (
    <GlassChoice
      onClick={onClick}
      aria-pressed={liked}
      aria-label={liked ? "Je n'aime plus" : "J'aime"} tone={liked ? "wrong" : "idle"} className={`inline-flex items-center gap-1.5 font-semibold tabular-nums ${small ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm"}`}>
      <Heart className={`${small ? "w-3.5 h-3.5" : "w-4 h-4"} transition-transform ${liked ? "fill-current scale-110" : ""}`} aria-hidden="true" />
      {count}
    </GlassChoice>
  );
}
