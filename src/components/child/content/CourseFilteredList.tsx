import type { ComponentProps, ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import type Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import CatalogEmptyState from "@/components/child/content/CatalogEmptyState";

/** Vue « contenus d'un seul cours » (venant du bouton de fin de cours) :
 * lien de retour au catalogue complet, puis titre et grille, ou encart vide. */
export default function CourseFilteredList({
  backHref, backLabel, isEmpty, emptyEmblem, emptyTitle, emptyText, heading, children,
}: {
  backHref: string;
  backLabel: string;
  isEmpty: boolean;
  emptyEmblem: ComponentProps<typeof Emblem3D>["kind"];
  emptyTitle: string;
  emptyText: ReactNode;
  heading: ReactNode;
  /** Cartes de contenu. */
  children: ReactNode;
}) {
  return (
    <div className="space-y-8">
      <GlassButton href={backHref} variant="outline" size="sm">
        <ArrowLeft size={20} />
        {backLabel}
      </GlassButton>

      {isEmpty ? (
        <CatalogEmptyState emblem={emptyEmblem} title={emptyTitle}>{emptyText}</CatalogEmptyState>
      ) : (
        <>
          <h2 className="text-2xl font-bold text-[var(--greek-blue)]">{heading}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {children}
          </div>
        </>
      )}
    </div>
  );
}
