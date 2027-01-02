"use client";

import { useState, type ReactNode } from "react";
import { Calculator, ExternalLink, Save } from "lucide-react";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import Emblem3D, { type EmblemKind } from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { useToast } from "@/components/Toast";
import ThemeSettings from "./ThemeSettings";
import PageTextSettings from "./PageTextSettings";
import { TABLE_MAX, TABLE_MIN, type MentalMathSettings } from "@/lib/mentalMath/settings";
import { range } from "@/lib/mentalMath/numbers";

function Card({ emblem, title, subtitle, children }: { emblem: EmblemKind; title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)] space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[var(--greek-blue)] flex items-center gap-3"><Emblem3D kind={emblem} size={28} float={false} /> {title}</h2>
        <p className="text-sm text-gray-500">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

export default function AdminMentalMathClient({ initialSettings }: { initialSettings: MentalMathSettings }) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/mental-math", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Enregistrement impossible");
      setSettings(data.settings);
      toast.success("Réglages enregistrés.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const saveButton = (
    <GlassButton variant="navy" size="sm" onClick={save} disabled={saving}>
      <Save className="w-4 h-4" /> Enregistrer
    </GlassButton>
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Calculator}
        title="Calcul mental"
        subtitle="Thèmes, classes, tables et textes des pages publiques. Pour tout couper : Fonctionnalités."
        actions={<>
          <GlassButton variant="outline" size="sm" href="/calcul-mental" external><ExternalLink className="w-4 h-4" /> Voir la page</GlassButton>
          {saveButton}
        </>}
      />
      <Card emblem="target" title="Thèmes d'entraînement" subtitle="Les classes cochées voient le thème en premier ; les autres élèves y ont aussi accès.">
        <ThemeSettings themes={settings.themes} onChange={(themes) => setSettings({ ...settings, themes })} />
      </Card>
      <Card emblem="book" title="Tables de multiplication" subtitle="Plus grande table affichée.">
        <GlassSegmentedControl
          size="sm"
          options={range(TABLE_MIN, TABLE_MAX).map((n) => ({ id: String(n), label: String(n) }))}
          value={String(settings.tableMax)}
          onChange={(id) => setSettings({ ...settings, tableMax: Number(id) })}
        />
      </Card>
      <Card emblem="chat" title="Textes des pages publiques" subtitle="Titre, introduction et questions fréquentes de chaque page.">
        <PageTextSettings pages={settings.pages} onChange={(pages) => setSettings({ ...settings, pages })} />
      </Card>
      <div className="flex justify-end">{saveButton}</div>
    </div>
  );
}
