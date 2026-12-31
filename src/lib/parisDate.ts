/**
 * Dates affichées dans les pages rendues d'abord côté serveur : même texte partout.
 * `toLocaleDateString("fr-FR", { month: "short", hour… })` ne donne pas le même texte selon le moteur (Node côté serveur,
 * Safari ou Chrome côté navigateur : « 05 nov., 13:38 » ou « 05 nov. à 13:38 »), ce qui provoque une erreur
 * d'hydratation React (#418). Ici, seuls des chiffres sont lus du moteur ; les mois sont écrits en dur.
 */
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

const partsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Paris", day: "numeric", month: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23",
});

const dayFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });

/** Jour AAAA-MM-JJ à Paris : la seule définition d'« aujourd'hui » (quotas, fiches, séries). */
export const parisDay = (d: Date | string | number = new Date()): string => dayFormatter.format(new Date(d));

/** Jour AAAA-MM-JJ décalé de `n` jours. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function parisParts(date: Date) {
  const get = (type: string) => Number(partsFormatter.formatToParts(date).find((p) => p.type === type)?.value ?? NaN);
  return { day: get("day"), month: get("month"), hour: get("hour"), minute: get("minute") };
}

/** « 05 nov. » ou, avec `time`, « 05 nov. 13:38 » (heure de Paris). `pad` : jour sur 2 chiffres. */
export function formatParisDayMonth(value: string | number | Date, { time = false, pad = true }: { time?: boolean; pad?: boolean } = {}): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const { day, month, hour, minute } = parisParts(date);
  const two = (n: number) => String(n).padStart(2, "0");
  const base = `${pad ? two(day) : day} ${MONTHS[month - 1]}`;
  return time ? `${base} ${two(hour)}:${two(minute)}` : base;
}

/** Dernière seconde d'un jour AAAA-MM-JJ à Paris (heure d'été ou d'hiver) : « expire le » comprend ce jour. */
export function endOfParisDay(day: string): string {
  const summer = new Date(`${day}T23:59:59+02:00`);
  const winter = new Date(`${day}T23:59:59+01:00`);
  return (parisDay(winter) === day ? winter : summer).toISOString();
}
