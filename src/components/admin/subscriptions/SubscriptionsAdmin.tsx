"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import Emblem3D from "@/components/Emblem3D";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import type { Subscriber } from "@/lib/adminSubscribers";
import type { PricingConfig } from "@/lib/pricingConfig";
import CodesTab from "./codes/CodesTab";
import { useCodes } from "./codes/useCodes";
import PlansTab from "./plans/PlansTab";
import PricingTab from "./PricingTab";
import RestrictionsTab from "./restrictions/RestrictionsTab";
import { useRuleDrafts } from "./restrictions/useRuleDrafts";
import SubscribersTab from "./subscribers/SubscribersTab";
import { countByPlan, countRows, toRows, type Filters } from "./subscribers/subscriberList";
import { useSubscribers } from "./subscribers/useSubscribers";
import { useToast } from "./Toast";
import type { AdminPlan, ReferralCode } from "./types";
import { usePlans } from "./usePlans";
import { usePricing } from "./usePricing";

const TABS = [
  { id: "plans", label: "Formules" },
  { id: "rules", label: "Restrictions" },
  { id: "subscribers", label: "Abonnés" },
  { id: "codes", label: "Codes et offerts" },
  { id: "pricing", label: "Page tarifs" },
];

/** Espace abonnements : les données arrivent chargées du serveur, chaque onglet a son dossier. */
export default function SubscriptionsAdmin({ initialPlans, initialCodes, initialPricingConfig, initialSubscribers, parents }: {
  initialPlans: AdminPlan[];
  initialCodes: ReferralCode[];
  initialPricingConfig: PricingConfig;
  initialSubscribers: Subscriber[];
  parents: number;
}) {
  const [tab, setTab] = useState("plans");
  const [family, setFamily] = useState("");
  const [filters, setFilters] = useState<Filters>({ query: "", state: "tous", planIds: [] });
  const { notify, node } = useToast();
  const plans = usePlans(initialPlans, notify);
  const pricing = usePricing(initialPricingConfig, notify);
  const codes = useCodes(initialCodes, notify);
  const drafts = useRuleDrafts(plans.plans, plans.setPlans, notify);
  const subscribers = useSubscribers(initialSubscribers, notify);
  const rows = toRows(subscribers.subscribers, plans.plans);
  const counts = countByPlan(rows);
  const kinds = countRows(rows);

  const stats = [
    { label: "Payants", value: kinds.payant, emblem: "card" },
    { label: "En essai", value: kinds.essai, emblem: "clock" },
    { label: "Offerts", value: kinds.offert, emblem: "gift" },
    { label: "Impayés", value: rows.filter((r) => r.state === "impaye").length, emblem: "alert" },
  ] as const;

  return (
    <div className="space-y-5">
      <AdminPageHeader icon={CreditCard} title="Abonnements" subtitle="Formules, droits, abonnés, codes et page des tarifs" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-4 flex items-center gap-3">
            <Emblem3D kind={s.emblem} size={40} float={false} className="shrink-0" />
            <div><p className="text-2xl font-bold text-gray-800">{s.value}</p><p className="text-xs text-gray-500">{s.label}</p></div>
          </div>
        ))}
      </div>
      <GlassSegmentedControl className="max-w-full" options={TABS} value={tab} onChange={setTab} />
      {tab === "plans" && (
        <PlansTab
          plans={plans} pricing={pricing} notify={notify} counts={counts}
          onShowSubscribers={(planIds) => { setFilters({ query: "", state: "tous", planIds }); setTab("subscribers"); }}
          onShowRules={(key) => { setFamily(key); setTab("rules"); }}
        />
      )}
      {tab === "rules" && <RestrictionsTab plans={plans.plans} drafts={drafts} counts={counts} family={family} onFamily={setFamily} />}
      {tab === "subscribers" && <SubscribersTab rows={rows} plans={plans.plans} actions={subscribers} parents={parents} filters={filters} onFilters={setFilters} />}
      {tab === "codes" && <CodesTab codes={codes} notify={notify} rows={rows} plans={plans.plans} actions={subscribers} />}
      {tab === "pricing" && <PricingTab plans={plans} pricing={pricing} />}
      {node}
    </div>
  );
}
