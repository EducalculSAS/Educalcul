import { forumTextIssue } from "@/lib/forumFilter";
import { validateName, validateUsername } from "@/lib/validation";

/** Prénoms, noms et pseudos se lisent sur le forum : mêmes interdits que les messages. */
export const NAME_REFUSED = "Ce prénom, nom ou pseudo n'est pas accepté (grossièreté ou coordonnées). Choisissez-en un autre.";

/** null si le prénom ou le nom est acceptable, sinon le message à afficher. */
export function personNameError(value: string, { optional = false } = {}): string | null {
  const name = value.trim();
  if (!name) return optional ? null : "Le prénom et le nom ne peuvent pas être vides.";
  if (name.length > 100) return "Ce prénom ou ce nom est trop long.";
  return forumTextIssue(name) ? NAME_REFUSED : null;
}

/** Inscription d'un parent : la règle du profil plus celle des caractères, la même à l'écran et sur le serveur. */
export function signupNameError(value: string, { optional = false } = {}): string | null {
  const problem = personNameError(value, { optional });
  if (problem || !value.trim()) return problem;
  return validateName(value) ? null : "Le prénom et le nom ne peuvent contenir que des lettres, espaces, tirets et apostrophes.";
}

export function usernameError(value: string): string | null {
  if (!validateUsername(value.trim(), 30)) return "Pseudo invalide : 3 à 30 caractères (lettres, chiffres, tiret, underscore).";
  return forumTextIssue(value) ? NAME_REFUSED : null;
}
