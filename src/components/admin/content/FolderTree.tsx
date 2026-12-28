import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronRight } from "lucide-react";
import Emblem3D from "@/components/Emblem3D";
import CheckMark from "@/components/ui/CheckMark";
import ProgressiveList from "@/components/ui/ProgressiveList";
import type { TreeRow } from "@/lib/folderTree";

export type TreeItem = Omit<TreeRow, "folder"> & { id: number | null; name: string; count?: number };

/** Arbre de dossiers : un clic choisit une ligne, le chevron (ou les flèches du clavier) la déplie. */
export default function FolderTree({
  items,
  currentId,
  chosenId,
  onChoose,
  onToggle,
}: {
  items: TreeItem[];
  currentId: number | null;
  chosenId: number | null | undefined;
  onChoose: (id: number | null) => void;
  onToggle: (id: number) => void;
}) {
  const tree = useRef<HTMLDivElement>(null);
  const [focusId, setFocusId] = useState(currentId);
  const tabId = items.some((i) => i.id === focusId) ? focusId : items[0]?.id;
  const currentIndex = items.findIndex((i) => i.id === currentId);

  useEffect(() => {
    tree.current?.querySelector('[data-current="true"]')?.scrollIntoView({ block: "center" });
  }, []);

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const item = items[index];
    let next: number | undefined;
    if (e.key === "ArrowDown") next = index + 1;
    else if (e.key === "ArrowUp") next = index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    else if (e.key === "ArrowRight") {
      if (item.open) next = index + 1;
      else if (item.hasChildren) onToggle(item.id!);
    } else if (e.key === "ArrowLeft") {
      if (item.open) onToggle(item.id!);
      else next = items.slice(0, index).findLastIndex((i) => i.depth < item.depth);
    } else return;
    e.preventDefault();
    if (next !== undefined) tree.current?.querySelectorAll<HTMLElement>('[role="treeitem"]')[next]?.focus();
  };

  return (
    <div ref={tree} role="tree" aria-label="Dossier de destination">
      <ProgressiveList items={items} atLeast={currentIndex + 1}>{(item, index) => {
        const current = item.id === currentId;
        const chosen = item.id === chosenId;
        return (
          <button
            key={item.id ?? "root"}
            type="button"
            role="treeitem"
            aria-level={item.depth + 1}
            aria-expanded={item.hasChildren ? item.open : undefined}
            aria-selected={chosen}
            aria-disabled={current || undefined}
            data-current={current}
            tabIndex={item.id === tabId ? 0 : -1}
            onFocus={() => setFocusId(item.id)}
            onClick={() => !current && onChoose(item.id)}
            onKeyDown={(e) => onKeyDown(e, index)}
            style={{ paddingLeft: item.depth * 20 }}
            className={`flex w-full min-h-11 pointer-fine:min-h-9 items-center gap-2 rounded-lg pr-3 text-left text-sm ${
              chosen ? "bg-blue-50 font-semibold text-[var(--greek-blue)]" : current ? "cursor-default text-gray-400" : "text-gray-800 hover:bg-gray-100"
            }`}
          >
            <span
              className={`flex w-8 shrink-0 self-stretch items-center justify-center text-gray-500 ${item.hasChildren ? "cursor-pointer" : "invisible"}`}
              onClick={(e) => { e.stopPropagation(); if (item.hasChildren) onToggle(item.id!); }}
              aria-hidden="true"
            >
              <ChevronRight size={16} className={`transition-transform ${item.open ? "rotate-90" : ""}`} />
            </span>
            <Emblem3D kind="folder" size={22} float={false} className={`shrink-0 ${current ? "opacity-40" : ""}`} />
            <span className="min-w-0 flex-1 break-words py-1">{item.name}</span>
            {current && <span className="shrink-0 text-xs italic">ici</span>}
            {chosen && <CheckMark size={16} />}
            {!!item.count && <span className="min-w-6 shrink-0 text-right text-xs font-normal text-gray-400">{item.count}</span>}
          </button>
        );
      }}</ProgressiveList>
    </div>
  );
}
