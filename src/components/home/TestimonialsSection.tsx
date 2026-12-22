import CheckMark from "@/components/ui/CheckMark";
import GlassButton from "@/components/ui/GlassButton";
import { TrustpilotLogo, TrustpilotStars } from "@/components/ui/Trustpilot";
import { trustpilotNumber, trustpilotScale, TP_FONT } from "@/lib/trustpilot";
import type { ReviewCardData } from "@/lib/manualReviews";
import type { ReviewRatingOverride } from "@/lib/reviewRatingOverride";

const REVIEW_URL = "https://fr.trustpilot.com/review/educalcul.com";
const WRITE_URL = "https://fr.trustpilot.com/evaluate/educalcul.com";
const INK = "var(--tp-ink, #191919)";
const SOFT = "var(--tp-soft, #555)";

/** Rendu côté serveur : les avis sont récupérés au moment du rendu de la page (voir src/lib/manualReviews.ts). */
export default function TestimonialsSection({
  reviews,
  ratingOverride,
  compact = false,
}: {
  reviews: ReviewCardData[];
  ratingOverride?: ReviewRatingOverride;
  /** Bandeau Trustpilot seul (accueil), sans les avis individuels. */
  compact?: boolean;
}) {
  const computedRating = reviews.length
    ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
    : null;

  const useOverride = ratingOverride?.enabled;
  const rating = useOverride ? ratingOverride!.rating : computedRating;
  const count = (useOverride ? ratingOverride!.count : reviews.length).toLocaleString("fr-FR");

  const score = rating !== null ? (
    <span className="text-base" style={{ color: SOFT }}>
      TrustScore <strong style={{ color: INK }}>{trustpilotNumber(rating)}</strong> | {count} avis
    </span>
  ) : (
    <span className="text-base" style={{ color: SOFT }}>Donnez votre avis</span>
  );
  const label = rating !== null && <strong className="text-lg" style={{ color: INK }}>{trustpilotScale(rating).label}</strong>;

  if (compact) {
    return (
      <GlassButton href={REVIEW_URL} external variant="outline" className="!rounded-[28px] flex-wrap !gap-x-4 !gap-y-2" style={{ fontFamily: TP_FONT }}>
        {label}
        <TrustpilotStars rating={rating ?? 0} height={28} />
        {score}
        <TrustpilotLogo height={28} />
      </GlassButton>
    );
  }

  return (
    <div style={{ fontFamily: TP_FONT }}>
      <div className="flex flex-col items-center gap-3 mb-8 text-center">
        {label}
        <TrustpilotStars rating={rating ?? 0} height={44} />
        {score}
        <TrustpilotLogo height={32} />
        <div className="flex flex-col sm:flex-row items-center gap-3 mt-3">
          <GlassButton href={WRITE_URL} external size="sm" style={{ backgroundColor: "#00b67a", color: "#fff", borderColor: "rgba(255,255,255,0.35)" }}>
            Laisser un avis
          </GlassButton>
          <GlassButton href={REVIEW_URL} external size="sm" variant="outline">
            Voir sur Trustpilot
          </GlassButton>
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="flex flex-wrap justify-center gap-4">
          {reviews.slice(0, 8).map((r) => (
            <article
              key={r.id}
              className="w-full sm:w-[320px] rounded-lg p-5 flex flex-col gap-3 text-left"
              data-keep-light
              style={{ background: "#fff", border: "1px solid #dcdce6", color: "#191919" }}
            >
              <header className="flex items-center gap-3 pb-3 border-b" style={{ borderColor: "#ebebf2" }}>
                <span className="w-11 h-11 rounded-full flex items-center justify-center text-base font-bold flex-shrink-0" style={{ background: "#d2d2df", color: "#191919" }}>
                  {r.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold truncate">{r.name}</span>
                  <span className="block text-xs" style={{ color: "#6c6c85" }}>{r.total_reviews} avis{r.country ? ` · ${r.country}` : ""}</span>
                </span>
              </header>
              <div className="flex items-center justify-between gap-2">
                <TrustpilotStars rating={r.rating} height={20} />
                {r.published_at && (
                  <time className="text-xs" style={{ color: "#6c6c85" }} dateTime={r.published_at}>
                    {new Date(r.published_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                  </time>
                )}
              </div>
              {r.title && <h3 className="text-base font-bold leading-snug">{r.title}</h3>}
              <p className="text-sm leading-relaxed flex-1">{r.text.length > 220 ? r.text.slice(0, 217) + "…" : r.text}</p>
              {r.is_verified && (
                <p className="text-xs font-semibold" style={{ color: "#6c6c85" }}><CheckMark className="w-3.5 h-3.5 inline -mt-0.5" aria-hidden="true" /> Vérifié</p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
