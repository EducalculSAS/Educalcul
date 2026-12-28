import { memo, type ReactNode } from "react";

/** Garde l'affichage tel quel tant que `when` est vrai : une grille cachée derrière une fenêtre n'est pas recalculée à chaque lettre tapée. */
const Frozen = memo(function Frozen({ children }: { when: boolean; children: ReactNode }) {
  return <>{children}</>;
}, (_before, next) => next.when);

export default Frozen;
