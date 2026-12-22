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

  // Méthode : un tableau de classe, écrit à la craie.
  if (look === "tableau") {
    return (
      <section className="max-w-3xl mx-auto rounded-xl border-[10px] border-[#8a6a3a] bg-[#1f3d33] px-6 sm:px-10 py-8 text-white shadow-lg" aria-label={title}>
        <h2 className={`${DISPLAY} text-2xl mb-6 text-center underline decoration-dashed decoration-white/40 underline-offset-8`}>{title}</h2>
        <dl className="space-y-4 text-sm">
          {facts.map((f) => (
            <div key={f.label} className="flex flex-col sm:flex-row sm:gap-4">
              <dt className="shrink-0 sm:w-40 font-semibold text-[#f3d98b]">{f.label}</dt>
              <dd className="leading-relaxed text-white/90">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs mt-6 text-right text-white/55">{date}</p>
      </section>
    );
  }

  // À propos : un manifeste centré, en grandes lignes.
  if (look === "manifeste") {
    return (
      <section className="max-w-2xl mx-auto text-center" aria-label={title}>
        <h2 className={`${DISPLAY} text-2xl mb-8 text-[var(--greek-blue)]`}>{title}</h2>
        <dl>
          {facts.map((f, i) => (
            <div key={f.label}>
              {i > 0 && <span aria-hidden="true" className="block my-5 text-[var(--greek-gold)]">◆</span>}
              <dt className="text-xs font-semibold mb-1 text-[var(--greek-gold-text)]">{f.label}</dt>
              <dd className="font-serif text-lg leading-relaxed text-[var(--greek-blue)]">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs mt-8 text-[var(--text-muted)]">{date}</p>
      </section>
    );
  }

  // Calia : des questions qu'on lui pose, et ses réponses.
  if (look === "dialogue") {
    return (
      <section aria-label={title}>
        <div className="flex items-center justify-center gap-3 mb-10">
          <Image src="/logoAI.png" alt="" width={36} height={36} className="w-9 h-9 object-contain" />
          <h2 className={`${DISPLAY} text-2xl text-[var(--greek-blue)]`}>{title}</h2>
        </div>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-9">
          {facts.map((f) => (
            <div key={f.label} className="relative pl-12">
              <span aria-hidden="true" className={`${DISPLAY} absolute left-0 -top-2 text-5xl leading-none text-[var(--greek-gold)]`}>?</span>
              <dt className={`${DISPLAY} text-base mb-1.5 text-[var(--greek-blue)]`}>{f.label}</dt>
              <dd className="text-sm leading-relaxed text-[var(--text-muted)]">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs mt-10 text-center text-[var(--text-muted)]">{date}</p>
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
