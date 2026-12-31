/** Programmes officiels (PDF Éduscol) par niveau de l'application. */
export const PDF_LINKS: Record<string, { label: string; url: string }[]> = {
  cp: [{ label: "Programme Cycle 2 (CP-CE1-CE2)", url: "https://eduscol.education.gouv.fr/document/17415/download" }],
  ce1: [{ label: "Programme Cycle 2 (CP-CE1-CE2)", url: "https://eduscol.education.gouv.fr/document/17415/download" }],
  ce2: [{ label: "Programme Cycle 2 (CP-CE1-CE2)", url: "https://eduscol.education.gouv.fr/document/17415/download" }],
  cm1: [{ label: "Programme Cycle 3 (CM1-CM2-6e)", url: "https://eduscol.education.gouv.fr/document/17416/download" }],
  cm2: [{ label: "Programme Cycle 3 (CM1-CM2-6e)", url: "https://eduscol.education.gouv.fr/document/17416/download" }],
  "6eme": [{ label: "Programme Cycle 3 (CM1-CM2-6e)", url: "https://eduscol.education.gouv.fr/document/17416/download" }],
  "5eme": [{ label: "Programme Cycle 4 (5e-4e-3e)", url: "https://eduscol.education.gouv.fr/document/17418/download" }],
  "4eme": [{ label: "Programme Cycle 4 (5e-4e-3e)", url: "https://eduscol.education.gouv.fr/document/17418/download" }],
  "3eme": [{ label: "Programme Cycle 4 (5e-4e-3e)", url: "https://eduscol.education.gouv.fr/document/17418/download" }],
  "2nde": [{ label: "Programme Seconde GT", url: "https://eduscol.education.gouv.fr/document/18358/download" }],
  "1ere-generale-maths": [{ label: "Programme Première : Mathématiques (spé)", url: "https://eduscol.education.gouv.fr/document/18360/download" }],
  "terminale-generale-maths": [{ label: "Programme Terminale : Mathématiques (spé)", url: "https://eduscol.education.gouv.fr/document/18361/download" }],
  "terminale-generale-expertes": [{ label: "Programme Terminale : Mathématiques expertes", url: "https://eduscol.education.gouv.fr/document/18362/download" }],
};

/** Le PDF déposé par l'admin passe avant le lien Éduscol, pour tous les niveaux. */
export function programmeLinks(level: string, dbPdf?: { file_url: string }): { label: string; url: string }[] {
  return dbPdf ? [{ label: "Programme officiel (PDF)", url: dbPdf.file_url }] : (PDF_LINKS[level] ?? []);
}
