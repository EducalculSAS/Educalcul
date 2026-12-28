/** Silhouette de page, affichée au clic sur un lien en attendant la vraie page (fichiers `loading.tsx`). `hero` : pages élève et parent. */
export default function PageSkeleton({ hero = false }: { hero?: boolean }) {
  const cards = (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-36 !rounded-[20px]" />)}
    </div>
  );
  if (!hero) {
    return (
      <div role="status" aria-label="Chargement" className="space-y-6">
        <div className="skeleton h-10 w-64 max-w-full" />
        <div className="skeleton h-14 !rounded-[20px]" />
        {cards}
      </div>
    );
  }
  return (
    <div role="status" aria-label="Chargement">
      <div className="mb-8 rounded-b-[40px] bg-[var(--greek-blue)] px-4 pb-12 pt-8 md:pt-12">
        <div className="mx-auto max-w-6xl space-y-3">
          <div className="skeleton skeleton-dark h-9 w-72 max-w-full" />
          <div className="skeleton skeleton-dark h-5 w-48" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-8">{cards}</div>
    </div>
  );
}
