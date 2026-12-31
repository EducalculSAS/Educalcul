/** États acceptés par la base (contrainte support_tickets_status_check). */
export const SUPPORT_STATUSES = ["Ouvert", "En cours", "Répondu", "Résolu"] as const;

/** État d'un ticket après une réponse de la personne : l'équipe doit le revoir. */
export const REOPENED_STATUS: (typeof SUPPORT_STATUSES)[number] = "Ouvert";
