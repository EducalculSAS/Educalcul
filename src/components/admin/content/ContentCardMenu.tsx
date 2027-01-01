import { plainMath } from "@/lib/plainMath";
import { ArrowDown, ArrowUp, Copy, Edit, Eye, Trash2 } from "lucide-react";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassMenu from "@/components/ui/GlassMenu";

/** Actions d'une carte de contenu (cours, exercice, quiz) : ordre, « … », voir et modifier. `order` absent : l'ordre ne peut pas changer (recherche ou filtre). */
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
    // Le clic sur la carte ouvre l'éditeur : ces boutons ne doivent pas le déclencher en plus.
    <div className="ml-auto flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {order && (
        <>
          <GlassIconButton icon={ArrowUp} color="navy" onClick={() => order.move(-1)} disabled={order.isFirst} aria-label={`Monter ${plainMath(title)} dans l'ordre`} />
          <GlassIconButton icon={ArrowDown} color="navy" onClick={() => order.move(1)} disabled={order.isLast} aria-label={`Descendre ${plainMath(title)} dans l'ordre`} />
        </>
      )}
      <GlassMenu
        size="md"
        label={`Actions de ${plainMath(title)}`}
        items={[
          onDuplicate && { label: "Dupliquer", icon: Copy, onSelect: onDuplicate },
          { label: "Mettre à la corbeille", icon: Trash2, onSelect: onDelete, danger: true },
        ]}
      />
      <GlassIconButton icon={Eye} color="navy" onClick={onPreview} aria-label={`Prévisualiser ${plainMath(title)}`} />
      <GlassIconButton icon={Edit} color="navy" onClick={onEdit} aria-label={`Modifier ${plainMath(title)}`} />
    </div>
  );
}
