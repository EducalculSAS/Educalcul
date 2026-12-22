export const TP_GREEN = "#00b67a";
export const TP_FONT = '"Trustpilot Default", "Helvetica Neue", Helvetica, Arial, sans-serif';

/** Paliers Trustpilot : couleur des étoiles et mention affichée. */
export function trustpilotScale(score: number): { color: string; label: string } {
  if (score >= 4.3) return { color: TP_GREEN, label: "Excellent" };
  if (score >= 3.8) return { color: "#73cf11", label: "Bien" };
  if (score >= 2.8) return { color: "#ffce00", label: "Moyen" };
  if (score >= 1.8) return { color: "#ff8622", label: "Faible" };
  return { color: "#ff3722", label: "Mauvais" };
}

export const trustpilotNumber = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
