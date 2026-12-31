"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Play, Eye } from "lucide-react";
import MathText from "@/components/MathText";
import Emblem3D, { type EmblemKind } from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { FullscreenCloseContext } from "@/components/viewers/ViewerCloseButton";
import type { AttemptSummary } from "@/types/attempts";

/** « Lecteur ouvert », gardé dans l'adresse (`?lire=1`) : après un rechargement, l'élève reste dans le contenu au lieu
 * de revenir à sa page d'accueil. La position (leçon, question) vient ensuite de la progression enregistrée. */
export function useReaderOpen(): [boolean, (open: boolean) => void] {
  const params = useSearchParams();
  const [open, setOpen] = useState(() => params.get("lire") === "1");
  const set = (value: boolean) => {
    setOpen(value);
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("lire", "1");
    else url.searchParams.delete("lire");
    // `null` : avec l'état de Next, son routeur ignorerait la nouvelle adresse et l'effacerait ensuite.
    window.history.replaceState(null, "", url);
  };
  return [open, set];
}

/** Lecteur plein écran sous la barre de navigation (logo et menu restent visibles). Sans bandeau titre :
 * la croix est dans la barre du lecteur (`children`), fournie par le contexte. */
export function FullscreenViewer({ isPreview, onClose, children }: {
  isPreview: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const close = () => { if (isPreview) { window.close(); } else { onClose(); } };
  // La page cachée derrière le lecteur ne doit pas pouvoir défiler : sur iPhone, elle « attrapait » le geste à la place
  // du contenu, qui semblait alors bloqué jusqu'au rechargement.
  useEffect(() => {
    const locked = [document.documentElement, document.body];
    const before = locked.map((el) => [el.style.overflow, el.style.overscrollBehavior]);
    window.scrollTo(0, 0);
    locked.forEach((el) => { el.style.overflow = "hidden"; el.style.overscrollBehavior = "none"; });
    return () => locked.forEach((el, i) => { [el.style.overflow, el.style.overscrollBehavior] = before[i]; });
  }, []);
  return (
    <div className="fixed inset-x-0 bottom-0 top-[calc(var(--nav-h)+var(--imp-banner-h,0px))] z-50 bg-white flex flex-col overflow-clip">
      <div className="flex-1 min-h-0 overflow-clip">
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

/** Bandeau d'en-tête d'un contenu : image ou emblème, puis pastille dorée et titre. L'emblème est au-dessus du titre, jamais
 * derrière : le bandeau grandit avec un titre long. */
export function ContentHero({ emblem, image, badge, title }: { emblem: EmblemKind; image?: string | null; badge: string; title: string }) {
  return (
    <div className="relative min-h-56 md:min-h-80 bg-[var(--greek-blue)] overflow-hidden flex flex-col justify-end text-white">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- adresse libre saisie par l'admin : next/image ne peut pas l'optimiser
        <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 opacity-10 pattern-grid-lg" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      {!image && (
        <div className="relative flex-1 flex items-center justify-center pt-6">
          <Emblem3D kind={emblem} size={104} onDark />
        </div>
      )}
      <div className={`relative p-6 md:p-8 ${image ? "pt-24" : "pt-3 md:pt-3"}`}>
        <div className="inline-block px-3 py-1 bg-[var(--greek-gold)] text-[var(--greek-blue)] text-xs font-bold rounded-full mb-3 shadow-md">
          <MathText text={badge} />
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-[family-name:var(--font-display)] text-shadow-sm text-balance">
          <MathText text={title.replace(/ ([:?!;])/g, "\u00a0$1")} />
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
      className="text-base max-sm:!px-4 mb-1"
      style={limitReached ? { opacity: 0.6, pointerEvents: "none" } : undefined}
    >
      <Play className="w-5 h-5 shrink-0 fill-current" />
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
          const failed = a.passed === false || (a.passed == null && (a.score_percent ?? 0) < 50);
          return (
            <div key={i} className={`flex items-center justify-between text-sm ${rowBgClass} rounded-lg px-3 py-2 border border-[rgba(197,161,72,0.15)]`}>
              <span className="text-gray-500">
                {a.completed_at ? new Date(a.completed_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "-"}
              </span>
              <span className="flex items-center gap-2">
                <span className={`font-bold ${pending || a.training ? "text-gray-400" : failed ? "text-red-500" : "text-green-600"}`}>
                  {a.training ? `Entraînement${a.training_percent != null ? ` : ${a.training_percent}%` : ""}` : pending ? "En attente" : `${a.score_percent ?? 0}%`}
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
