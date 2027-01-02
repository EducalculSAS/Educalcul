import Reveal from "@/components/home/Reveal";

/** Le même en-tête pour toutes les sections de l'accueil : surtitre, titre, une phrase. */
export default function SectionTitle({ eyebrow, title, children, id }: { eyebrow: string; title: string; children?: React.ReactNode; id?: string }) {
  return (
    <Reveal className="mx-auto mb-10 md:mb-14 max-w-2xl text-center" y={20}>
      <p className="mb-2 text-sm font-semibold" style={{ color: "var(--greek-gold-text)" }}>{eyebrow}</p>
      <h2 id={id} className="font-[family-name:var(--font-display)] font-bold leading-tight" style={{ color: "var(--greek-blue)", fontSize: "clamp(1.7rem, 3vw, 2.5rem)" }}>
        {title}
      </h2>
      {children && <p className="mt-4 text-base leading-relaxed" style={{ color: "var(--text-muted)" }}>{children}</p>}
    </Reveal>
  );
}
