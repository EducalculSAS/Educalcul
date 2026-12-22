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
};

/** Écran de fin partagé par les lecteurs d'exercice et de quiz. */
export default function ResultScreen({ title, emblem, badge, badgeGold, heading, message, stats, passed, percentage, threshold, bestScorePercent, showGoal, actions }: ResultScreenProps) {
  return (
    <div className="flex flex-col h-full overflow-y-auto bg-[var(--greek-cream)]">
      <div className="container mx-auto px-3 py-4 md:px-4 md:py-6 max-w-5xl">
        <div className="bg-white rounded-[20px] shadow-lg border-2 border-[rgba(197,161,72,0.25)] overflow-hidden">
          {/* Bandeau aux couleurs du site */}
          <div className="relative h-56 md:h-72 overflow-hidden flex items-center justify-center bg-[var(--greek-blue)]" style={{ backgroundImage: "radial-gradient(circle at 50% 30%, rgba(197,161,72,0.28), transparent 60%)" }}>
            <Emblem3D kind={emblem} onDark size={112} className="-translate-y-8 md:-translate-y-10" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent flex items-end">
              <div className="p-5 md:p-8 text-white w-full">
                <div className={`inline-flex items-center gap-2 px-3 py-1 text-xs font-bold rounded-full mb-3 shadow-md ${badgeGold ? "bg-[var(--greek-gold)] text-[var(--greek-blue)]" : "bg-amber-400 text-amber-950"}`}>
                  {badge}
                </div>
                <h1 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-display)] mb-2"><MathText text={title} /></h1>
              </div>
            </div>
          </div>

          <div className="p-5 md:p-8">
            <div className="flex flex-col md:flex-row gap-6 md:gap-8">
              {/* Left */}
              <div className="flex-grow">
                <h2 className="text-2xl font-bold text-[var(--greek-blue)] mb-4 flex items-center gap-2">
                  <Emblem3D kind="trophy" size={32} float={false} />
                  {heading}
                </h2>
                <p className="text-gray-600 leading-relaxed mb-6">{message}</p>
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
                    Ton meilleur score reste {bestScorePercent}%
                  </p>
                )}
                {showGoal && threshold > 0 && (
                  <div className={`mt-4 flex items-center gap-2 text-sm font-bold px-4 py-3 rounded-xl ${passed ? "bg-green-50 text-green-700 border border-green-200" : "bg-amber-50 text-amber-800 border border-amber-200"}`}>
                    {passed ? <CheckMark className="w-4 h-4 shrink-0" /> : <Target className="w-4 h-4 shrink-0" />}
                    {passed ? `Objectif atteint (${threshold} % demandés)` : `Objectif : ${threshold} % pour valider. Tu as ${percentage} %, encore un effort !`}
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
