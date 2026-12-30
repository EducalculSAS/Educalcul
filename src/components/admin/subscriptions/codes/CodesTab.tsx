"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import SubscriberList from "../subscribers/SubscriberList";
import type { Row } from "../subscribers/subscriberList";
import type { SubscriberActions } from "../subscribers/useSubscribers";
import { CARD, SECTION_TITLE } from "../shared";
import type { AdminPlan, Notify, ReferralCode } from "../types";
import CodeDialog from "./CodeDialog";
import CodeList from "./CodeList";
import type { CodesApi } from "./useCodes";

export default function CodesTab({ codes, notify, rows, plans, actions }: {
  codes: CodesApi;
  notify: Notify;
  rows: Row[];
  plans: AdminPlan[];
  actions: SubscriberActions;
}) {
  const [view, setView] = useState("promo");
  const [dialog, setDialog] = useState<{ code: ReferralCode | null } | null>(null);
  const referral = view === "referral";
  const items = codes.codes.filter((c) => !!c.owner === referral);
  const offered = rows.filter((r) => r.kind === "offert");

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={SECTION_TITLE}><Emblem3D kind="gift" size={28} float={false} />Codes et formules offertes</h2>
        {view === "promo" && <GlassButton size="sm" variant="navy" onClick={() => setDialog({ code: null })}><Plus size={16} /><span>Nouveau code</span></GlassButton>}
      </div>
      <GlassSegmentedControl
        className="max-w-full my-3"
        size="sm"
        options={[{ id: "promo", label: "Codes promo" }, { id: "referral", label: "Parrainage" }, { id: "offered", label: "Offerts" }]}
        value={view}
        onChange={setView}
      />
      {view === "offered" ? (
        <>
          <p className="text-sm text-gray-500">{offered.length} formule(s) offerte(s) en cours. Pour en offrir une à un nouveau compte : sa fiche dans Utilisateurs.</p>
          <SubscriberList rows={offered} plans={plans} actions={actions} listKey="offered" />
        </>
      ) : (
        <CodeList items={items} referral={referral} codes={codes} notify={notify} onEdit={(code) => setDialog({ code })} />
      )}
      {dialog && <CodeDialog editing={dialog.code} codes={codes} onClose={() => setDialog(null)} />}
    </section>
  );
}
