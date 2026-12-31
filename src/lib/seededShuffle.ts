/** Mélange stable tiré d'une graine : le serveur et le lecteur affichent le même ordre, sans rien enregistrer. */
export function seededShuffle<T>(arr: T[], seed: string): T[] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const rand = () => {
    h = (h * 1664525 + 1013904223) >>> 0;
    return h / 4294967296;
  };
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** À chaque nouvel essai, choix et paires changent d'ordre (le premier garde l'ordre d'origine). */
export function attemptOrder<T>(list: T[], id: string, attempt: number): T[] {
  // « Aucune de ces réponses », « Les deux » : leur place a un sens.
  if (!attempt || list.some((o) => typeof o === "string" && /aucune|toutes? les|les (deux|trois)/i.test(o))) return list;
  return seededShuffle(list, `${id}#${attempt}`);
}
