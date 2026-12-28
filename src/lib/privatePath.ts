/** Espaces connectés : pages calculées à la demande, propres à chaque compte. */
export function isPrivatePath(path: string | null): boolean {
  return /^\/(admin|parent|child|dashboard)(\/|\?|#|$)/.test(path ?? "");
}
