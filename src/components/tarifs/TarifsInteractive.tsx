"use client";

import CheckMark from "@/components/ui/CheckMark";
import GlassCheckbox from "@/components/ui/GlassCheckbox";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X, Star, ArrowRight, Sparkles, Info } from "lucide-react";
import type { Plan } from "@/lib/plans";
import { FEATURE_ROWS, featureValue, intervalLabel } from "@/lib/planFeatures";
import GlassButton from "@/components/ui/GlassButton";
import SignupButton from "@/components/public/SignupButton";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import GlassCloseButton from "@/components/ui/GlassCloseButton";
import { DEFAULT_PERIODS, type BillingPeriod } from "@/lib/billingPeriods";
import { DEFAULT_VISIBILITY, type PricingLayout, type PricingVisibility } from "@/lib/pricingConfig";
import PeriodChips from "@/components/PeriodChips";
import { groupPlans, type PlanGroup } from "@/lib/planGroups";

/* Une colonne du comparateur. */
interface CompareItem {
  key: string; // plan-<id>
  name: string;
  price: number;
  billing_interval: string;
  features: Record<string, boolean | number | string | null>;
}


/* ─── Plan detail modal ─── */
function PlanModal({ plan, onClose, signupsOpen }: { plan: Plan; onClose: () => void; signupsOpen: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleClose() {
    setVisible(false);
    setTimeout(onClose, 260);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{
        background: visible ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0)",
        backdropFilter: visible ? "blur(4px)" : "none",
        transition: "background 0.26s, backdrop-filter 0.26s",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl overflow-hidden"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible
            ? "translateY(0) scale(1)"
            : "translateY(32px) scale(0.97)",
          transition: "opacity 0.26s, transform 0.26s",
        }}
      >
        <div className="sm:hidden w-10 h-1 bg-gray-200 rounded-full mx-auto mt-3 mb-1" />

        <div
          className="px-8 pt-6 pb-7 text-center relative"
          style={{ background: "var(--greek-blue)" }}
        >
          <div className="absolute top-4 right-4">
            <GlassCloseButton onClick={handleClose} variant="dark" size="sm" />
          </div>
          {plan.promo_description && (
            <div
              className="inline-flex items-center gap-1 text-xs font-bold mb-3"
              style={{ color: "var(--greek-gold)" }}
            >
              <Sparkles className="w-3 h-3" />
              {plan.promo_description}
            </div>
          )}
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white mb-1">
            {plan.name}
          </h2>
          {plan.description && (
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>
              {plan.description}
            </p>
          )}
          <div className="mt-5 flex items-end justify-center gap-1">
            <span className="font-[family-name:var(--font-display)] text-5xl font-bold text-white">
              {Number(plan.price) === 0 ? "Gratuit" : `${plan.price}€`}
            </span>
            {Number(plan.price) > 0 && (
              <span
                className="text-sm mb-2"
                style={{ color: "rgba(255,255,255,0.55)" }}
              >
                {intervalLabel(plan.billing_interval)}
              </span>
            )}
          </div>
          {plan.trial_days > 0 && (
            <div
              className="inline-block mt-3 px-3 py-1 rounded-full text-xs font-semibold"
              style={{
                background: "rgba(197,161,72,0.18)",
                color: "var(--greek-gold)",
              }}
            >
              {plan.trial_days} jours d&apos;essai gratuit
            </div>
          )}
        </div>

        <div className="px-8 py-6">
          <ul className="space-y-3 mb-6">
            {FEATURE_ROWS.map((row) => {
              const { label, included } = featureValue(row.key, plan);
              return (
                <li key={row.key} className="flex items-center gap-3">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${included ? "bg-[rgba(197,161,72,0.12)]" : "bg-gray-50"}`}
                  >
                    {included ? (
                      <CheckMark
                        className="w-3 h-3"
                       
                        aria-label="Inclus" />
                    ) : (
                      <X
                        className="w-3 h-3 text-gray-300"
                        aria-label="Non inclus"
                      />
                    )}
                  </div>
                  <span
                    className={`text-sm flex-1 ${included ? "text-[var(--text-dark)]" : "text-gray-300"}`}
                  >
                    {row.label}
                  </span>
                  {included && label !== "Inclus" && (
                    <span
                      className="text-xs font-semibold"
                      style={{ color: "var(--greek-gold)" }}
                    >
                      {label}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <SignupButton
            open={signupsOpen}
            variant="gold"
            fullWidth
            className="font-[family-name:var(--font-display)] font-bold text-sm"
          >
            <span className="inline-flex items-center gap-2">
              {Number(plan.price) === 0
                ? "Commencer gratuitement"
                : "Choisir ce plan"}
              <ArrowRight className="w-4 h-4" />
            </span>
          </SignupButton>
        </div>
      </div>
    </div>
  );
}

/* ─── Fiche d'une formule avec le choix de la durée dedans (présentation « par formule ») ─── */
function PlanGroupCard({ group, autoPopular, allowPopular, hideCompare, cardsVisible, onOpen, comparePlanIds, onToggleCompare }: {
  group: PlanGroup<Plan>;
  autoPopular: boolean;
  /** Une seule formule porte le badge « Populaire » : sinon il ne distingue plus rien. */
  allowPopular: boolean;
  hideCompare: boolean;
  cardsVisible: boolean;
  onOpen: (p: Plan) => void;
  comparePlanIds: Set<number>;
  onToggleCompare: (id: number) => void;
}) {
  const initial = () => group.plans.find((p) => p.features?.popular === true) ?? group.plans[0];
  const [sel, setSel] = useState<string>(() => String(initial().id));
  const plan = group.plans.find((p) => String(p.id) === sel) ?? initial();
  return (
    <PlanCard
      plan={plan}
      displayName={group.name}
      popular={Number(plan.price) > 0 && ((allowPopular && plan.features?.popular === true) || autoPopular)}
      hideChildren={false}
      cardsVisible={cardsVisible}
      onOpen={() => onOpen(plan)}
      hideCompare={hideCompare}
      compareChecked={comparePlanIds.has(plan.id)}
      onToggleCompare={() => onToggleCompare(plan.id)}
      chips={<PeriodChips plans={group.plans} value={plan.id} onChange={setSel} />}
    />
  );
}

/**
 * Les fiches de formules, EXACTEMENT comme sur la page Tarifs : une fiche par formule avec le choix de la durée dedans
 * (présentation « byPlan »), ou un sélecteur de période au-dessus des fiches (« byPeriod »). Même ordre (formules
 * payantes dans l'ordre réglé en admin, gratuite à la fin), même fiche « Populaire ». Utilisé par /tarifs et par l'aperçu
 * de la page d'accueil, pour qu'ils ne divergent jamais.
 */
export function PlansGrid({
  plans,
  periods,
  layout,
  popularAuto,
  cardsVisible,
  hideCompare,
  comparePlanIds,
  onToggleCompare,
  onOpen,
}: {
  plans: Plan[];
  periods: BillingPeriod[];
  layout: PricingLayout;
  popularAuto: boolean;
  cardsVisible: boolean;
  hideCompare: boolean;
  comparePlanIds: Set<number>;
  onToggleCompare: (id: number) => void;
  onOpen: (p: Plan) => void;
}) {
  const [interval, setInterval] = useState<string>(() => (periods.some((p) => p.id === "month") ? "month" : periods[0]?.id ?? "month"));

  if (layout === "byPlan") {
    // Une fiche par formule : « Solo - 1 mois », « Solo - 1 an »… se regroupent sous « Solo ».
    const groupedAll = groupPlans(plans.filter((p) => Number(p.price) === 0 || periods.some((x) => x.id === p.billing_interval)));
    const paidGroups = groupedAll.filter((g) => Number(g.plans[0].price) > 0);
    const groups = [...paidGroups, ...groupedAll.filter((g) => Number(g.plans[0].price) === 0)];
    const anyGroupFlagged = paidGroups.some((g) => g.plans.some((p) => p.features?.popular === true));
    // Plusieurs formules mises en avant : seule la dernière (la plus complète) garde le badge.
    const badgeKey = [...paidGroups].reverse().find((g) => g.plans.some((p) => p.features?.popular === true))?.key;
    if (groups.length === 0) return <p className="text-center text-[var(--text-muted)] py-20">Aucun plan disponible pour le moment.</p>;
    return (
      <div className={`grid grid-cols-1 gap-8 ${groups.length === 2 ? "md:grid-cols-2 max-w-3xl mx-auto" : groups.length === 1 ? "max-w-md mx-auto" : "md:grid-cols-3"}`}>
        {groups.map((g, idx) => (
          <PlanGroupCard
            key={g.key}
            group={g}
            autoPopular={popularAuto && !anyGroupFlagged && paidGroups.length > 1 && idx === 1 && Number(g.plans[0].price) > 0}
            allowPopular={g.key === badgeKey}
            hideCompare={hideCompare}
            cardsVisible={cardsVisible}
            onOpen={onOpen}
            comparePlanIds={comparePlanIds}
            onToggleCompare={onToggleCompare}
          />
        ))}
      </div>
    );
  }

  const list = plans.filter((p) => p.billing_interval === interval);
  return (
    <>
      <div className="flex justify-center mb-10">
        <GlassSegmentedControl options={periods.map((p) => ({ id: p.id, label: p.label }))} value={interval} onChange={setInterval} size="sm" />
      </div>
      {list.length === 0 ? (
        <p className="text-center text-[var(--text-muted)] py-20">Aucun plan disponible pour le moment.</p>
      ) : (
        <div className={`grid grid-cols-1 gap-8 ${list.length === 2 ? "md:grid-cols-2 max-w-3xl mx-auto" : list.length === 1 ? "max-w-md mx-auto" : "md:grid-cols-3"}`}>
          {list.map((plan, idx) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              popular={list.some((p) => p.features?.popular === true) ? plan.features?.popular === true : popularAuto && list.length > 1 && idx === 1}
              hideChildren={false}
              cardsVisible={cardsVisible}
              onOpen={() => onOpen(plan)}
              hideCompare={hideCompare}
              compareChecked={comparePlanIds.has(plan.id)}
              onToggleCompare={() => onToggleCompare(plan.id)}
            />
          ))}
        </div>
      )}
    </>
  );
}

/* ─── Plan card (used in both Familles and Lycéens tabs) ─── */
function PlanCard({
  plan,
  popular,
  hideChildren,
  cardsVisible,
  onOpen,
  compareChecked,
  onToggleCompare,
  hideCompare = false,
  displayName,
  chips,
}: {
  plan: Plan;
  /** « Solo » au lieu de « Solo - 1 mois » (présentation par formule). */
  displayName?: string;
  /** Choix de la durée sous le nom (présentation par formule). */
  chips?: ReactNode;
  popular: boolean;
  hideChildren: boolean;
  cardsVisible: boolean;
  onOpen: () => void;
  compareChecked: boolean;
  onToggleCompare: () => void;
  hideCompare?: boolean;
}) {
  const rows = FEATURE_ROWS.slice(0, 4).filter(
    (r) => !(hideChildren && r.key === "max_children"),
  );
  return (
    <div
      className="h-full"
      style={{
        position: "relative",
        zIndex: popular ? 10 : 1,
        opacity: cardsVisible ? undefined : 0,
        animation: cardsVisible
          ? `cardIn 0.5s ease-out ${popular ? "180ms" : "0ms"} both`
          : "none",
      }}
    >
      <div
        className="relative flex flex-col bg-white rounded-2xl group h-full"
        style={{
          border: popular
            ? "2px solid var(--greek-gold)"
            : "1px solid var(--greek-border)",
          boxShadow: popular
            ? "0 8px 40px rgba(197,161,72,0.18)"
            : "0 2px 12px rgba(15,30,58,0.05)",
        }}
      >
        {popular && (
          <div className="absolute -top-4 left-1/2 -translate-x-1/2">
            <div className="px-4 py-1.5 rounded-full text-xs font-bold bg-[var(--greek-gold)] text-black shadow-md flex items-center gap-1.5">
              <Star className="w-3 h-3 fill-current" /> Populaire
            </div>
          </div>
        )}

        <div className="px-7 pt-8 pb-5 text-center border-b border-[var(--greek-border)]">
          <div className="min-h-[26px] mb-3 flex flex-wrap items-center justify-center gap-2">
            {/* Avec un essai gratuit, seul le badge vert s'affiche : la mention dorée disait la même chose. */}
            {plan.promo_description && !(plan.trial_days > 0) && (
              <div className="inline-flex items-center gap-1 text-xs font-bold text-[var(--greek-gold)]">
                <Sparkles className="w-3 h-3" />
                {plan.promo_description}
              </div>
            )}
            {plan.trial_days > 0 && (
              <div className="inline-block px-3 py-1 bg-green-50 text-green-700 text-xs font-semibold rounded-full border border-green-200">
                {plan.trial_days} jours d&apos;essai gratuit
              </div>
            )}
          </div>
          <h3 className="font-[family-name:var(--font-display)] font-bold text-xl text-[var(--greek-blue)] mb-1">
            {displayName ?? plan.name}
          </h3>
          {plan.description && (
            <p className="text-sm text-[var(--text-muted)]">
              {plan.description}
            </p>
          )}
        </div>

        {chips}

        <div className="px-7 py-6 text-center border-b border-[var(--greek-border)]">
          <div className="flex items-end justify-center gap-1">
            <span className="font-[family-name:var(--font-display)] text-4xl font-bold text-[var(--greek-blue)]">
              {Number(plan.price) === 0 ? "Gratuit" : `${plan.price}€`}
            </span>
            {Number(plan.price) > 0 && (
              <span className="text-sm text-[var(--text-muted)] mb-1.5">
                {intervalLabel(plan.billing_interval)}
              </span>
            )}
          </div>
        </div>

        <div className="px-7 py-6 flex-grow flex flex-col">
          <ul className="space-y-2.5 mb-6">
            {rows.map((row) => {
              const { label, included } = featureValue(row.key, plan);
              if (!included) return null;
              return (
                <li key={row.key} className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-[rgba(197,161,72,0.12)] flex items-center justify-center flex-shrink-0">
                    <CheckMark
                      className="w-3 h-3"
                      aria-hidden="true" />
                  </div>
                  <span className="text-sm text-[var(--text-dark)] flex-1">
                    {row.label}
                  </span>
                  {label !== "Inclus" && (
                    <span className="text-xs font-semibold text-[var(--greek-gold-text)]">
                      {label}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-auto">
            <GlassButton
              onClick={onOpen}
              variant={popular ? "navy" : "outline"}
              fullWidth
              className="font-bold font-[family-name:var(--font-display)]"
            >
              Voir les détails <ArrowRight className="w-4 h-4" />
            </GlassButton>

            {!hideCompare && (
              <label
                className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer select-none"
                style={{ color: "var(--text-muted)" }}
              >
                <GlassCheckbox
                  checked={compareChecked}
                  onChange={onToggleCompare}
                  
                />
                Comparer
              </label>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Comparison table (driven by generic CompareItem list) ─── */
function ComparisonTable({
  items,
  onRemove,
}: {
  items: CompareItem[];
  onRemove: (key: string) => void;
}) {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [tip, setTip] = useState<string | null>(null);

  return (
    <div className="overflow-x-auto overflow-y-hidden rounded-2xl border border-gray-100 shadow-sm">
      <table className="w-full min-w-[560px] border-collapse">
        <thead>
          <tr>
            <th
              className="sticky top-0 z-20 text-left px-6 py-5 text-xs font-semibold"
              style={{
                background: "var(--greek-blue)",
                color: "rgba(255,255,255,0.55)",
                width: "34%",
              }}
            >
              Fonctionnalité
            </th>
            {items.map((item) => (
              <th
                key={item.key}
                className="sticky top-0 z-20 text-center px-4 py-0"
                style={{ background: "var(--greek-blue)", minWidth: 150 }}
              >
                <div className="py-5 relative">
                  <GlassCloseButton variant="dark" size="sm" className="absolute top-2 right-2" onClick={() => onRemove(item.key)} aria-label="Retirer de la comparaison" />
                  <div
                    className="font-bold text-sm"
                    style={{ color: "rgba(255,255,255,0.9)" }}
                  >
                    {item.name}
                  </div>
                  <div className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-white">
                    {Number(item.price) === 0
                      ? "Gratuit"
                      : `${item.price.toFixed(2)}€`}
                    {Number(item.price) > 0 && (
                      <span
                        className="text-xs font-normal ml-0.5"
                        style={{ color: "rgba(255,255,255,0.55)" }}
                      >
                        {intervalLabel(item.billing_interval)}
                      </span>
                    )}
                  </div>
                </div>
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {FEATURE_ROWS.map((row, rIdx) => (
            <tr
              key={row.key}
              onMouseEnter={() => setHoveredRow(rIdx)}
              onMouseLeave={() => setHoveredRow(null)}
              style={{
                background:
                  hoveredRow === rIdx
                    ? "rgba(197,161,72,0.04)"
                    : rIdx % 2 === 0
                      ? "white"
                      : "var(--greek-cream)",
              }}
            >
              <td
                className="px-6 py-4 border-b"
                style={{ borderColor: "var(--greek-border)" }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="text-sm font-medium"
                    style={{ color: "var(--greek-blue)" }}
                  >
                    {row.label}
                  </span>
                  {row.tip && (
                    <button
                      onMouseEnter={() => setTip(row.tip!)}
                      onMouseLeave={() => setTip(null)}
                      className="relative"
                    >
                      <Info className="w-3.5 h-3.5 text-gray-300 hover:text-gray-400 transition-colors" />
                      {tip === row.tip && (
                        <div
                          className="absolute left-5 bottom-0 z-30 w-52 px-3 py-2 text-xs rounded-xl shadow-xl pointer-events-none"
                          style={{
                            background: "var(--greek-blue)",
                            color: "rgba(255,255,255,0.8)",
                          }}
                        >
                          {row.tip}
                        </div>
                      )}
                    </button>
                  )}
                </div>
              </td>

              {items.map((item) => {
                const { label, included } = featureValue(row.key, item);
                return (
                  <td
                    key={item.key}
                    className="px-4 py-4 text-center border-b"
                    style={{ borderColor: "var(--greek-border)" }}
                  >
                    {included ? (
                      label === "Inclus" ? (
                        <div className="flex justify-center">
                          <div
                            className="w-6 h-6 rounded-full flex items-center justify-center"
                            style={{ background: "rgba(197,161,72,0.12)" }}
                          >
                            <CheckMark
                              className="w-3.5 h-3.5"
                             
                              aria-label="Inclus" />
                          </div>
                        </div>
                      ) : (
                        <span
                          className="text-xs font-semibold px-2 py-1 rounded-lg"
                          style={{
                            background: "rgba(197,161,72,0.08)",
                            color: "var(--text-dark)",
                          }}
                        >
                          {label}
                        </span>
                      )
                    ) : (
                      <div className="flex justify-center">
                        <X
                          className="w-4 h-4 text-gray-200"
                          aria-label="Non inclus"
                        />
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Tout ce qui est réellement interactif sur /tarifs : cartes de plan et
 * comparateur. Isolé en client island, reçoit les plans
 * déjà chargés côté serveur (plus de skeleton de chargement à l'arrivée). Le
 * hero, la garantie et la mini-FAQ restent rendus côté serveur autour de ce
 * composant. */
export default function TarifsInteractive({
  initialPlans,
  periods = DEFAULT_PERIODS,
  visibility = DEFAULT_VISIBILITY,
  layout = "byPeriod",
  popularAuto = true,
  signupsOpen = true,
}: {
  /** Faux quand l'admin a coupé les inscriptions. */
  signupsOpen?: boolean;
  /** Un onglet par période, ou une fiche par formule avec le choix de la durée dedans. */
  layout?: PricingLayout;
  /** Étiquette « Populaire » automatique sur la fiche du milieu quand aucune n'est marquée. */
  popularAuto?: boolean;
  initialPlans: Plan[];
  /** Onglets de périodes proposés (réglés en admin : Abonnements). */
  periods?: BillingPeriod[];
  /** Blocs que l'admin affiche ou masque. */
  visibility?: PricingVisibility;
}) {
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [cardsVisible, setCardsVisible] = useState(false);
  const cardsRef = useRef<HTMLDivElement>(null);

  const [comparePlanIds, setComparePlanIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    const t = setTimeout(() => setCardsVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

  const togglePlanCompare = (id: number) => {
    setComparePlanIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const compareItems: CompareItem[] = [
    ...initialPlans
      .filter((p) => comparePlanIds.has(p.id))
      .map((p) => ({
        key: `plan-${p.id}`,
        name: p.name,
        price: Number(p.price),
        billing_interval: p.billing_interval,
        features: p.features,
      })),
  ];

  const removeCompare = (key: string) => {
    const id = Number(key.replace("plan-", ""));
    setComparePlanIds((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
  };

  return (
    <>
      <section className="py-20 bg-[var(--greek-cream)]" ref={cardsRef}>
        <div className="container mx-auto px-6 max-w-5xl">
          <style>{`
            @keyframes cardIn { from { opacity:0; transform:translateY(28px); } to { opacity:1; transform:translateY(0); } }
          `}</style>

          <>
            {/* Niveau de titre manquant entre le titre de la page (h1) et les formules (h3) : repère pour les lecteurs d'écran. */}
              <h2 className="sr-only">Nos formules</h2>
              <PlansGrid
                plans={initialPlans}
                periods={periods}
                layout={layout}
                popularAuto={popularAuto}
                cardsVisible={cardsVisible}
                hideCompare={!visibility.comparator}
                comparePlanIds={comparePlanIds}
                onToggleCompare={togglePlanCompare}
                onOpen={setSelectedPlan}
              />
          </>

          {visibility.comparator && compareItems.length >= 2 && (
            <div className="mt-16">
              <div className="text-center mb-8">
                <h2 className="font-[family-name:var(--font-display)] font-bold text-2xl md:text-3xl text-[var(--greek-blue)] mb-3">
                  Comparateur
                </h2>
                <div className="flex flex-wrap justify-center gap-2">
                  {compareItems.map((item) => (
                    <span
                      key={item.key}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold"
                      style={{
                        background: "rgba(197,161,72,0.12)",
                        color: "var(--greek-blue)",
                      }}
                    >
                      {item.name}
                      <GlassCloseButton variant="dark" size="sm" onClick={() => removeCompare(item.key)} aria-label="Retirer" />
                    </span>
                  ))}
                </div>
              </div>
              <ComparisonTable items={compareItems} onRemove={removeCompare} />
            </div>
          )}
        </div>
      </section>

      {selectedPlan && (
        <PlanModal plan={selectedPlan} signupsOpen={signupsOpen} onClose={() => setSelectedPlan(null)} />
      )}
    </>
  );
}
