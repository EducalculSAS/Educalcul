"use client";

import Emblem3D from "@/components/Emblem3D";
import PlanChooser, { toChooserPlans } from "@/components/PlanChooser";
import { CARD, SECTION_TITLE } from "./shared";
import { sortPlans } from "./types";
import type { PlansApi } from "./usePlans";
import type { PricingApi } from "./usePricing";

/** La page des tarifs telle que les clients la voient, modifiable en place. */
export default function PricingTab({ plans, pricing }: { plans: PlansApi; pricing: PricingApi }) {
  const { config, change } = pricing;
  return (
    <section className={CARD}>
      <h2 className={SECTION_TITLE}><Emblem3D kind="tag" size={28} float={false} />Page des tarifs</h2>
      <p className="text-sm text-gray-500 mt-1 mb-4">Vue exacte du site. Réordonnez les fiches, changez leur période et cliquez les valeurs du sur-mesure.</p>
      <div className="bg-[var(--greek-cream)] rounded-2xl border border-[rgba(197,161,72,0.25)] p-3 sm:p-6">
        <PlanChooser
          plans={toChooserPlans(sortPlans(plans.plans))}
          onChoosePlan={() => {}}
          onChooseCustom={() => {}}
          planCta={() => "Choisir"}
          customCtaLabel="S'abonner"
          labels={config}
          admin={{
            onReorder: plans.reorder,
            onMoveInterval: plans.moveInterval,
            onTogglePopular: (id) => plans.togglePopular(id, config.layout !== "byPlan"),
            onToggleVisible: plans.toggleVisible,
            onVisibilityChange: (visibility) => change({ visibility }),
            onTabLabelsChange: (tabs) => change({ tabs }),
            onLayoutChange: (layout) => change({ layout }),
            onPopularAutoChange: (popularAuto) => change({ popularAuto }),
            onPeriodsChange: pricing.changePeriods,
            pricing: config.custom,
            onPricingChange: (custom) => change({ custom }),
            dirty: pricing.dirty,
            saving: pricing.saving,
            onSave: pricing.save,
          }}
        />
      </div>
    </section>
  );
}
