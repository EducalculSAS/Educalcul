/** Pastille rouge d'un compteur (menu admin, corbeille) ; rien à zéro. `label` : ce qui est compté, pour les lecteurs d'écran. */
export default function CountBadge({ count, label, className = "" }: { count: number; label: string; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center ${className}`}
      aria-label={`${count} ${label}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
