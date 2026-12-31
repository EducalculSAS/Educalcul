import { plainMath } from "@/lib/plainMath";
import { ArrowDown, ArrowUp, Copy, Edit, Eye, Trash2 } from "lucide-react";
import GlassMenu from "@/components/ui/GlassMenu";

/** Actions d'une carte de contenu (cours, exercice, quiz), toutes dans « … » : la carte elle-même ouvre déjà l'éditeur. `order` absent : l'ordre ne peut pas changer (recherche ou filtre). */
export default function ContentCardMenu({
  title,
  onPreview,
  onEdit,
  onDuplicate,
  onDelete,
  order,
}: {
  title: string;
  onPreview: () => void;
  onEdit: () => void;
  onDuplicate?: () => void;
  onDelete: () => void;
  order?: { isFirst: boolean; isLast: boolean; move: (direction: -1 | 1) => void };
}) {
  return (
    // Le clic sur la carte ouvre l'éditeur : le menu ne doit pas le déclencher en plus.
    <div className="ml-auto" onClick={(e) => e.stopPropagation()}>
      <GlassMenu
        size="md"
        label={`Actions de ${plainMath(title)}`}
        items={[
          { label: "Modifier", icon: Edit, onSelect: onEdit },
          { label: "Voir comme un élève", icon: Eye, onSelect: onPreview },
          onDuplicate && { label: "Dupliquer", icon: Copy, onSelect: onDuplicate },
          order && { label: "Monter dans l'ordre", icon: ArrowUp, onSelect: () => order.move(-1), disabled: order.isFirst, keepOpen: true },
          order && { label: "Descendre dans l'ordre", icon: ArrowDown, onSelect: () => order.move(1), disabled: order.isLast, keepOpen: true },
          { label: "Mettre à la corbeille", icon: Trash2, onSelect: onDelete, danger: true },
        ]}
      />
    </div>
  );
}
