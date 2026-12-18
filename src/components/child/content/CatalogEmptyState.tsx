import Emblem3D from "@/components/Emblem3D";
import type { ComponentProps, ReactNode } from "react";

/** Encart « rien à afficher » des catalogues (dossier vide, cours sans exercice…). */
export default function CatalogEmptyState({ emblem, title, children }: {
  emblem: ComponentProps<typeof Emblem3D>["kind"];
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="text-center py-20 bg-[var(--greek-cream)] rounded-xl border border-[rgba(197,161,72,0.25)]">
      <div className="mb-4"><Emblem3D kind={emblem} size={88} /></div>
      <h3 className="text-xl font-bold text-[var(--greek-blue)] mb-2">{title}</h3>
      <p className="text-gray-500">{children}</p>
    </div>
  );
}
