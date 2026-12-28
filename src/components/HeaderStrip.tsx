import type { ReactNode } from "react";

/** Bandeau dans le flux de la page, entre l'en-tête et le contenu : il prolonge le bleu des en-têtes et ne recouvre rien. */
export default function HeaderStrip({ children }: { children: ReactNode }) {
  return <div className="bg-[var(--greek-blue)] px-4 pt-3">{children}</div>;
}
