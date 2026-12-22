"use client";

/**
 * Note, étoiles et logo comme sur Trustpilot : les images officielles de leur CDN, et un dessin identique en SVG si elles
 * ne se chargent pas. La couleur des étoiles suit la note (3,7 : trois étoiles et demie JAUNES, pas vertes).
 */
import { useCallback, useState, type ReactNode } from "react";
import { TP_FONT, TP_GREEN as GREEN, trustpilotNumber, trustpilotScale } from "@/lib/trustpilot";

const CDN = "https://cdn.trustpilot.net/brand-assets";
const GREY = "#dcdce6";

/** L'image officielle par-dessus le dessin de secours, qui disparaît seulement quand elle est vraiment arrivée. */
function Official({ src, className, children }: { src: string; className?: string; children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  // Image déjà en cache avant que la page soit interactive : onLoad ne se déclenche pas.
  const ref = useCallback((img: HTMLImageElement | null) => { if (img?.complete && img.naturalWidth > 0) setLoaded(true); }, []);
  return (
    <span className={`relative inline-block leading-none ${className ?? ""}`}>
      <span className={`block h-full ${loaded ? "invisible" : ""}`}>{children}</span>
      {/* eslint-disable-next-line @next/next/no-img-element -- fichier officiel Trustpilot, à servir tel quel */}
      <img ref={ref} src={src} alt="" aria-hidden="true" onLoad={() => setLoaded(true)} className={`absolute inset-0 w-full h-full object-contain ${loaded ? "" : "opacity-0"}`} />
    </span>
  );
}

/** Étoile blanche de Trustpilot, dans un carré de 96 (échancrure du bas comprise). */
const TILE_STAR = "M48 64.7 62.6 61l6.1 18.8L48 64.7zm33.6-24.3H55.9L48 16.2l-7.9 24.2H14.4l20.8 15-7.9 24.2 20.8-15 12.8-9.2 20.7-15z";

export function TrustpilotStars({ rating, height = 28 }: { rating: number; height?: number }) {
  const shown = Math.max(0, Math.min(5, Math.round(rating * 2) / 2));
  const { color } = trustpilotScale(rating);
  return (
    <span className="inline-block shrink-0 max-w-full" style={{ width: (height * 512) / 96, height }} role="img" aria-label={`${trustpilotNumber(rating)} sur 5`}>
      <Official src={`${CDN}/4.1.0/stars/stars-${shown}.svg`} className="w-full h-full">
        <svg viewBox="0 0 512 96" className="w-full h-full" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => {
            const fill = Math.max(0, Math.min(1, shown - i));
            return (
              <g key={i} transform={`translate(${i * 104} 0)`}>
                <rect width="96" height="96" fill={fill === 1 ? color : GREY} />
                {fill === 0.5 && <rect width="48" height="96" fill={color} />}
                <path d={TILE_STAR} fill="#fff" />
              </g>
            );
          })}
        </svg>
      </Official>
    </span>
  );
}

function LogoDrawing({ ink }: { ink: string }) {
  return (
    <svg viewBox="0 0 122 30" className="w-full h-full" aria-hidden="true">
      <g transform="translate(0 2) scale(1.1)">
        <path fill={GREEN} d="M24 9.31h-9.165L12.005.589l-2.84 8.723L0 9.3l7.422 5.397-2.84 8.714 7.422-5.388 4.583-3.326z" />
        <path fill="#005128" d="m17.227 16.67 2.19 6.742-7.413-5.388z" />
      </g>
      <text x="29" y="23" fill={ink} fontFamily={TP_FONT} fontWeight="700" fontSize="21" textLength="92" lengthAdjust="spacingAndGlyphs">Trustpilot</text>
    </svg>
  );
}

/** Logo officiel, version claire ou foncée selon le thème. */
export function TrustpilotLogo({ height = 28 }: { height?: number }) {
  return (
    <span className="inline-block shrink-0" style={{ width: (height * 122) / 30, height }} role="img" aria-label="Trustpilot">
      <Official src={`${CDN}/4.3.0/logo-black.svg`} className="w-full h-full tp-on-light"><LogoDrawing ink="#191919" /></Official>
      <Official src={`${CDN}/4.3.0/logo-white.svg`} className="w-full h-full tp-on-dark"><LogoDrawing ink="#ffffff" /></Official>
    </span>
  );
}
