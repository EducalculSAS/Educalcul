"use client";

import CheckMark from "@/components/ui/CheckMark";
import type { ReactNode } from "react";
import MathText from "@/components/MathText";
import Emblem3D from "@/components/Emblem3D";
import { Target } from "lucide-react";

type ResultScreenProps = {
  title: string;
  /** Emblème du bandeau (dépend du lecteur et de la réussite). */
  emblem: "trophy" | "pencil" | "quiz";
  /** Contenu de la pastille (icône + libellé). */
  badge: ReactNode;
  /** Pastille dorée (réussite, copie envoyée) ou ambrée. */
  badgeGold: boolean;
  heading: string;
  message: ReactNode;
  /** Chiffres affichés ; le dernier (réussite) est coloré s'il y en a trois. */
  stats: { value: string; sub: string }[];
  passed: boolean;
  percentage: number;
  threshold: number;
  /** Meilleur score à rappeler (laisser vide pour ne rien afficher). */
  bestScorePercent?: number;
  /** Affiche l'encart « Objectif » (pas pour une copie à corriger à la main). */
  showGoal: boolean;
  /** Boutons de l'encart « Et maintenant ? ». */
  actions: ReactNode;
  /** Cet essai compte-t-il, et quand se rattraper (voir lib/attemptNote.ts). */
  notice?: string | null;
  /** Raté rattrapé depuis : il compte comme réussi (la note affichée reste celle du raté). */
  recovered?: boolean;
};

/** Écran de fin partagé par les lecteurs d'exercice et de quiz. */
export default function ResultScreen({ title, emblem, badge, badgeGold, heading, message, stats, passed, percentage, threshold, bestScorePercent, showGoal, actions, notice, recovered }: ResultScreenProps) {
  const caughtUp = !!recovered && !passed;
  const reached = passed || caughtUp;
  return (
    <div className="flex flex-col h-full overflow-y-auto bg-[var(--greek-cream)]">
      <div className="container mx-auto px-3 py-4 md:px-4 md:py-6 max-w-5xl">
        <div className="bg-white rounded-[20px] shadow-lg border-2 border-[rgba(197,161,72,0.25)] overflow-hidden">
          {/* Bandeau aux couleurs du site : l'emblème au-dessus du titre, jamais derrière (un titre long le recouvrait). */}
          <div className="relative min-h-56 md:min-h-72 overflow-hidden flex flex-col justify-end bg-[var(--greek-blue)] text-white" style={{ backgroundImage: "radial-gradient(circle at 50% 30%, rgba(197,161,72,0.28), transparent 60%)" }}>
            <div className="flex-1 flex items-center justify-center pt-5">
              <Emblem3D kind={emblem} onDark size={104} />
            </div>
            <div className="px-5 pb-5 pt-3 md:px-8 md:pb-8">
              <div className={`inline-flex items-center gap-2 px-3 py-1 text-xs font-bold rounded-full mb-3 shadow-md ${badgeGold || caughtUp ? "bg-[var(--greek-gold)] text-[var(--greek-blue)]" : "bg-amber-400 text-amber-950"}`}>
                {caughtUp ? <><CheckMark className="w-3.5 h-3.5" /> Rattrapé</> : badge}
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-[family-name:var(--font-display)] text-balance"><MathText text={title} /></h1>
            </div>
          </div>

          <div className="p-5 md:p-8">
            <div className="flex flex-col md:flex-row gap-6 md:gap-8">
              {/* Left */}
              <div className="flex-grow">
                <h2 className="text-2xl font-bold text-[var(--greek-blue)] mb-4 flex items-center gap-2">
                  <Emblem3D kind="trophy" size={32} float={false} />
                  {caughtUp ? "Bravo" : heading}
                </h2>
                <p className="text-gray-600 leading-relaxed mb-6">{caughtUp ? "Regarde la correction pour revoir tes erreurs." : message}</p>
                {notice && <p className="mb-6 -mt-3 text-sm font-bold text-[var(--greek-blue)]" role="status">{notice}</p>}
                <div className={`grid gap-3 ${stats.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
                  {stats.map((s, i) => (
                    <div key={s.sub} className={`rounded-xl px-1 py-3 sm:p-4 text-center border ${i === 2 ? (passed ? "bg-green-50 border-green-300" : "bg-amber-50 border-amber-300") : "bg-[var(--greek-cream)] border-[rgba(197,161,72,0.25)]"}`}>
                      <p className={`text-lg sm:text-xl font-bold whitespace-nowrap tabular-nums ${i === 2 ? (passed ? "text-green-600" : "text-amber-700") : "text-[var(--greek-blue)]"}`}>{s.value}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{s.sub}</p>
                    </div>
                  ))}
                </div>
                {typeof bestScorePercent === "number" && bestScorePercent > percentage && (
                  <p className="mt-3 text-sm text-[var(--greek-blue)] font-bold">
                    Ton meilleur score reste {bestScorePercent}&nbsp;%
                  </p>
                )}
                {showGoal && threshold > 0 && (
                  <div className={`mt-4 flex items-center gap-2 text-sm font-bold px-4 py-3 rounded-xl ${reached ? "bg-green-50 text-green-700 border border-green-200" : "bg-amber-50 text-amber-800 border border-amber-200"}`}>
                    {reached ? <CheckMark className="w-4 h-4 shrink-0" /> : <Target className="w-4 h-4 shrink-0" />}
                    {caughtUp ? "Rattrapé : ce travail compte comme réussi." : passed ? `Objectif atteint (${threshold}\u00a0% demandés)` : `Objectif : ${threshold}\u00a0% pour valider. Tu as ${percentage}\u00a0%, encore un effort !`}
                  </div>
                )}
              </div>

              {/* Right CTA */}
              <div className="w-full md:w-80 flex-shrink-0">
                <div className="bg-[var(--greek-cream)] rounded-xl p-6 border border-[rgba(197,161,72,0.25)] sticky top-24 space-y-3">
                  <h3 className="text-xl font-bold text-[var(--greek-blue)] mb-2 text-center">Et maintenant ?</h3>
                  {actions}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
