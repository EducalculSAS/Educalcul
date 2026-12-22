import { SEO_UPDATED, formatFrDate } from "@/lib/seo/site";

/**
 * « En bref » : les faits essentiels de la page en quelques lignes, en texte simple, placés avant le détail. Les moteurs
 * de recherche et les assistants IA y trouvent une réponse directe et citable ; le lecteur y trouve l'essentiel.
 * Posé à même la page : un liseré doré et des filets, pas de fiche.
 */
export default function QuickFacts({ title = "En bref", facts, updated = SEO_UPDATED }: { title?: string; facts: { label: string; value: React.ReactNode }[]; updated?: string }) {
  return (
    <section className="border-l-2 border-[var(--greek-gold)] pl-5 sm:pl-8" aria-label={title}>
      <h2 className="font-[family-name:var(--font-display)] font-bold text-xl mb-5" style={{ color: "var(--greek-blue)" }}>{title}</h2>
      <dl className="grid grid-cols-1 sm:grid-cols-[minmax(0,13rem)_1fr] gap-x-6 text-sm">
        {facts.map((f) => (
          <div key={f.label} className="contents">
            <dt className="font-semibold pt-3" style={{ color: "var(--greek-blue)" }}>{f.label}</dt>
            <dd className="leading-relaxed pb-3 sm:pt-3 border-b border-[var(--greek-border)]" style={{ color: "var(--text-muted)" }}>{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs mt-5" style={{ color: "var(--text-muted)" }}>Mis à jour le <time dateTime={updated}>{formatFrDate(updated)}</time>.</p>
    </section>
  );
}
