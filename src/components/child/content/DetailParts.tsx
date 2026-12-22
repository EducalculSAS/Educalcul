"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Play, Eye } from "lucide-react";
import MathText from "@/components/MathText";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassCloseButton from "@/components/ui/GlassCloseButton";
import { FullscreenCloseContext } from "@/components/viewers/MobileCloseButton";
import type { AttemptSummary } from "@/types/attempts";

/** Lecteur plein écran sous la barre de navigation : bandeau titre + croix, puis le lecteur (`children`).
 * La croix ferme l'onglet en aperçu admin, sinon revient à la page d'aperçu. */
export function FullscreenViewer({ title, isPreview, onClose, children }: {
  title: string;
  isPreview: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const close = () => { if (isPreview) { window.close(); } else { onClose(); } };
  return (
    <div className="fixed inset-x-0 bottom-0 top-0 z-[1100] md:top-[calc(var(--nav-h)+var(--imp-banner-h,0px))] md:z-50 bg-white flex flex-col overflow-hidden">
      <div className="hidden md:flex items-center gap-3 p-4 border-b border-[var(--greek-gold)] bg-[var(--greek-blue)] text-white shrink-0">
        <h1 className="text-lg font-bold truncate flex-1"><MathText text={title} /></h1>
        <GlassCloseButton
          variant="dark"
          onClick={() => {
            if (isPreview) { window.close(); } else { onClose(); }
          }}
        />
      </div>
      <div className="flex-1 overflow-hidden pt-[env(safe-area-inset-top)] md:pt-0">
        <FullscreenCloseContext.Provider value={close}>{children}</FullscreenCloseContext.Provider>
      </div>
    </div>
  );
}

/** Bouton « Retour » des pages d'aperçu : ferme l'onglet en aperçu admin, sinon page précédente. */
export function DetailBackButton({ isPreview }: { isPreview: boolean }) {
  const router = useRouter();
  return (
    <div className="mb-6">
      <GlassButton
        onClick={() => {
          if (isPreview) {
            window.close();
          } else {
            router.back();
          }
        }}
        variant="ghost"
        size="sm"
      >
        <ArrowLeft className="w-4 h-4" />
        Retour
      </GlassButton>
    </div>
  );
}

/** Bas du bandeau d'en-tête (dégradé sombre) : pastille dorée + titre. */
export function HeroCaption({ badge, title }: { badge: string; title: string }) {
  return (
    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
      <div className="p-8 text-white w-full">
        <div className="inline-block px-3 py-1 bg-[var(--greek-gold)] text-[var(--greek-blue)] text-xs font-bold rounded-full mb-3 shadow-md">
          {badge}
        </div>
        <h1 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-display)] mb-2 text-shadow-sm">
          <MathText text={title} />
        </h1>
      </div>
    </div>
  );
}

/** Gros bouton de lancement de la carte latérale, grisé quand la limite d'essais est atteinte. */
export function StartAttemptButton({ limitReached, label, onStart }: {
  limitReached: boolean;
  label: string;
  onStart: () => void;
}) {
  return (
    <GlassButton
      onClick={() => {
        if (limitReached) return;
        onStart();
      }}
      variant={limitReached ? "ghost" : "navy"}
      fullWidth
      className="text-lg mb-1"
      style={limitReached ? { opacity: 0.6, pointerEvents: "none" } : undefined}
    >
      <Play className="w-6 h-6 fill-current" />
      {limitReached ? "Tentatives épuisées" : label}
    </GlassButton>
  );
}

/** « 2/3 tentatives utilisées » (ou simple espace quand il n'y a pas de limite). */
export function AttemptsCounter({ used, max }: { used: number; max: number | null | undefined }) {
  return (
    <>
      {!!max && (
        <p className="text-xs text-gray-500 text-center mb-4">
          {used}/{max} tentative{max > 1 ? "s" : ""} utilisée{used > 1 ? "s" : ""}
        </p>
      )}
      {!max && <div className="mb-4" />}
    </>
  );
}

/** Les 5 derniers essais, le plus récent en premier, avec le bouton « Voir ma correction » sur le premier.
 * `rowBgClass` : fond des lignes (diffère entre exercice et quiz) ; `showPending` : affiche « En attente » pour les copies à corriger à la main. */
export function AttemptsHistory({ attempts, rowBgClass, showPending, onViewCorrection }: {
  attempts: AttemptSummary[];
  rowBgClass: string;
  showPending: boolean;
  onViewCorrection: () => void;
}) {
  if (attempts.length === 0) return null;
  return (
    <div className="mt-6 pt-4 border-t border-[rgba(197,161,72,0.25)]">
      <h4 className="text-sm font-bold text-[var(--greek-blue)] mb-3">Tes derniers essais</h4>
      <div className="space-y-2">
        {attempts.slice(-5).reverse().map((a, i) => {
          const pending = showPending && a.pending;
          return (
            <div key={i} className={`flex items-center justify-between text-sm ${rowBgClass} rounded-lg px-3 py-2 border border-[rgba(197,161,72,0.15)]`}>
              <span className="text-gray-500">
                {a.completed_at ? new Date(a.completed_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "-"}
              </span>
              <span className="flex items-center gap-2">
                <span className={`font-bold ${pending ? "text-gray-400" : a.passed === false ? "text-red-500" : "text-green-600"}`}>
                  {pending ? "En attente" : `${a.score_percent ?? 0}%`}
                </span>
                {i === 0 && (
                  <GlassIconButton
                    icon={Eye}
                    onClick={onViewCorrection}
                    color="navy"
                    size="sm"
                    aria-label="Voir ma correction"
                  />
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
