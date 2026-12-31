// Partagé entre la page /contact (serveur) et ContactForm (client).
export const SUBJECTS = [
  "Question sur les abonnements",
  "Problème technique",
  "Problème de compte",
  "Question pédagogique",
  "Demande de partenariat",
  "Signaler un contenu",
  "Suggestion d'amélioration",
  "Autre",
];

/** Le serveur n'accepte que les sujets de la liste : la précision d'« Autre » est donc mise en tête du message. */
export function contactContent(subjectType: string, customSubject: string, message: string) {
  const detail = subjectType === "Autre" ? customSubject.trim() : "";
  return { subject: subjectType, message: detail ? `Précision du sujet : ${detail}\n\n${message}` : message };
}
