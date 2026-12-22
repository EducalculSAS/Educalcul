import Image from "next/image";
import { SEO_UPDATED, formatFrDate } from "@/lib/seo/site";

/**
 * « En bref » : les faits essentiels de la page en quelques lignes, en texte simple, placés avant le détail. Les moteurs
 * de recherche et les assistants IA y trouvent une réponse directe et citable ; le lecteur y trouve l'essentiel.
 * Chaque page a sa propre mise en forme (même texte, même balisage <dl>) : voir `look`.
 */
export type QuickFactsLook = "tableau" | "manifeste" | "dialogue" | "reperes";

const DISPLAY = "font-[family-name:var(--font-display)] font-bold";

export default function QuickFacts({ look, title = "En bref", facts, updated = SEO_UPDATED }: { look: QuickFactsLook; title?: string; facts: { label: string; value: React.ReactNode }[]; updated?: string }) {
  const date = <>Mis à jour le <time dateTime={updated}>{formatFrDate(updated)}</time>.</>;

  // Méthode : un panneau bleu nuit, les points séparés par un filet.
  if (look === "tableau") {
    return (
      <section className="max-w-3xl mx-auto rounded-3xl bg-[#0f1e3a] px-5 sm:px-10 py-6 sm:py-8 text-white" aria-label={title}>
        <h2 className={`${DISPLAY} text-xl mb-2 text-[#d3af57]`}>{title}</h2>
        <dl className="divide-y divide-white/10">
          {facts.map((f) => (
            <div key={f.label} className="py-3.5 flex flex-col gap-1 sm:flex-row sm:gap-4">
              <dt className="shrink-0 sm:w-40 text-sm font-semibold text-[#f3d98b]">{f.label}</dt>
              <dd className="text-sm leading-relaxed text-white/85">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs mt-2 text-white/50">{date}</p>
      </section>
    );
  }

  // À propos : une fiche d'identité, libellés à gauche.
  if (look === "manifeste") {
    return (
      <section className="max-w-2xl mx-auto" aria-label={title}>
        <h2 className={`${DISPLAY} text-xl mb-3 text-center text-[var(--greek-blue)]`}>{title}</h2>
        <dl className="border-t-2 border-[var(--greek-gold)]">
          {facts.map((f) => (
            <div key={f.label} className="grid grid-cols-[6.5rem_1fr] sm:grid-cols-[11rem_1fr] gap-3 py-3 border-b border-[var(--greek-border)]">
              <dt className="text-xs font-semibold pt-0.5 text-[var(--greek-gold-text)]">{f.label}</dt>
              <dd className="text-sm leading-relaxed text-[var(--greek-blue)] break-words">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs mt-4 text-center text-[var(--text-muted)]">{date}</p>
      </section>
    );
  }

  // Calia : des questions qu'on lui pose, et ses réponses.
  if (look === "dialogue") {
    return (
      <section aria-label={title}>
        <div className="flex items-center justify-center gap-2 mb-6">
          <Image src="/logoAI.png" alt="" width={28} height={28} className="w-7 h-7 object-contain" />
          <h2 className={`${DISPLAY} text-xl text-[var(--greek-blue)]`}>{title}</h2>
        </div>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-5">
          {facts.map((f) => (
            <div key={f.label} className="border-l-2 border-[var(--greek-gold)] pl-4">
              <dt className={`${DISPLAY} text-[15px] mb-1 text-[var(--greek-blue)]`}>{f.label}</dt>
              <dd className="text-sm leading-relaxed text-[var(--text-muted)]">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs mt-6 text-center text-[var(--text-muted)]">{date}</p>
      </section>
    );
  }

  // Pages par niveau : des repères alignés sur une règle graduée.
  return (
    <section aria-label={title}>
      <h2 className={`${DISPLAY} text-2xl mb-4 text-[var(--greek-blue)]`}>{title}</h2>
      <div aria-hidden="true" className="h-4 mb-6 border-b-2 border-[var(--greek-gold)] bg-[repeating-linear-gradient(90deg,var(--greek-gold)_0_1px,transparent_1px_12px)] bg-[length:100%_8px] bg-bottom bg-no-repeat" />
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="text-xs font-semibold mb-1 text-[var(--greek-gold-text)]">{f.label}</dt>
            <dd className="text-sm leading-relaxed text-[var(--greek-blue)]">{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs mt-6 text-[var(--text-muted)]">{date}</p>
    </section>
  );
}
