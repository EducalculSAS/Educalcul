"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PricingConfig } from "@/lib/pricingConfig";
import type { BillingPeriod } from "@/lib/billingPeriods";
import { send } from "./shared";
import type { Notify } from "./types";

const API = "/api/admin/pricing-config";

/** Affichage de la page des tarifs et forfait sur-mesure : brouillon local, enregistré d'un bloc. */
export function usePricing(initial: PricingConfig, notify: Notify) {
  const router = useRouter();
  const [config, setConfig] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const change = (patch: Partial<PricingConfig>) => {
    setConfig((c) => ({ ...c, ...patch }));
    setDirty(true);
  };

  const changePeriods = (periods: BillingPeriod[]) => {
    const label = (id: "month" | "quarter" | "semester" | "year") => periods.find((p) => p.id === id)?.label ?? config.intervals[id];
    change({ periods, intervals: { month: label("month"), quarter: label("quarter"), semester: label("semester"), year: label("year") } });
  };

  const put = async (next: PricingConfig) => {
    const { data, error } = await send<PricingConfig>(API, "PUT", next);
    if (error !== null) {
      notify("error", error);
      return false;
    }
    setConfig(data);
    setDirty(false);
    router.refresh();
    return true;
  };

  const save = async () => {
    setSaving(true);
    if (await put(config)) notify("success", "Tarifs enregistrés");
    setSaving(false);
  };

  /** Une durée libre choisie dans une formule devient une période proposée aux clients. */
  const addPeriod = async (period: BillingPeriod) =>
    config.periods.some((p) => p.id === period.id) || put({ ...config, periods: [...config.periods, period].sort((a, b) => a.months - b.months) });

  return { config, dirty, saving, change, changePeriods, save, addPeriod };
}

export type PricingApi = ReturnType<typeof usePricing>;
