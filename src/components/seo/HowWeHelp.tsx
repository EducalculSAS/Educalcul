import { BookOpen, ListChecks, PenLine, Sparkles, Users } from "lucide-react";
import FadeInSection from "@/components/home/FadeInSection";

const HOW = [
  { icon: BookOpen, title: "Des cours clairs", text: "Chaque notion est expliquée simplement, avec des exemples et des points d'attention." },
  { icon: PenLine, title: "Des exercices corrigés", text: "Chaque réponse est corrigée tout de suite, avec une explication de l'erreur." },
  { icon: ListChecks, title: "Des quiz de révision", text: "Des questions courtes pour vérifier qu'une notion est acquise." },
  { icon: Sparkles, title: "Calia, le tuteur IA", text: "Calia guide l'élève par questions et indices, sans donner la réponse." },
  { icon: Users, title: "Le suivi parent", text: "Le parent voit l'activité, les scores et les notions à retravailler." },
];

/** Les cinq piliers d'Educalcul, en liste à filets (pages publiques). */
export default function HowWeHelp() {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-12">
      {HOW.map((h, i) => (
        <li key={h.title} className="border-t border-[var(--greek-border)]">
          <FadeInSection delayMs={i * 80} className="flex gap-4 py-6">
            <h.icon className="w-6 h-6 shrink-0 text-[var(--greek-gold-text)]" aria-hidden="true" />
            <div>
              <h3 className="font-[family-name:var(--font-display)] font-bold text-lg mb-1 text-[var(--greek-blue)]">{h.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--text-muted)]">{h.text}</p>
            </div>
          </FadeInSection>
        </li>
      ))}
    </ul>
  );
}
