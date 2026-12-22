/**
 * Filtre AVANT publication du forum (sujets, réponses, modifications). Des élèves mineurs y écrivent : un message
 * est refusé s'il contient des coordonnées personnelles (e-mail, téléphone, lien, pseudo de réseau social, adresse),
 * une invitation à se retrouver ailleurs, ou une insulte. L'auteur voit pourquoi et peut corriger son message. Le
 * signalement après coup et la modération restent en place : ce filtre arrête le plus courant, pas tout.
 */

/** Lettres d'autres alphabets qui ressemblent aux nôtres (cyrillique, grec, arménien). */
const LOOKALIKES: Record<string, string> = {
  "а": "a", "в": "b", "е": "e", "к": "k", "м": "m", "н": "h", "о": "o", "р": "p", "с": "c", "т": "t", "у": "y", "х": "x", "і": "i", "ѕ": "s",
  "ј": "j", "ԁ": "d", "ո": "n", "α": "a", "ε": "e", "ι": "i", "ο": "o", "ρ": "p", "τ": "t", "υ": "u", "κ": "k", "ν": "v", "ı": "i", "ɡ": "g",
};
const LEET: Record<string, string> = { "0": "o", "@": "a", "4": "a", "1": "i", "|": "i", "3": "e", "$": "s", "5": "s", "7": "t", "9": "g" };

/**
 * Texte ramené à une forme comparable : écritures « fantaisie » (gras mathématique, pleine chasse, lettres cerclées)
 * remises en lettres simples, caractères invisibles et balises retirés, sans accents, en minuscules.
 */
export function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[\p{Diacritic}\p{Mark}\p{Cf}]/gu, "")
    .replace(/<\/?[a-z][^<>]{0,40}>/gi, "")
    .toLowerCase()
    .replace(/[^\x00-\x7f]/g, (c) => LOOKALIKES[c] ?? c);
}

/** Chiffres et signes utilisés comme lettres, seulement dans les suites de caractères qui contiennent une lettre. */
export function unleet(text: string): string {
  return text
    .replace(/\$(?=[a-z@0134579]{2})|(?<=[a-z])\$(?=[a-z])/g, "s") // « $alope » ; « $y = ky$ » reste une formule
    .replace(/[a-z0-9@|]+/g, (w) => (/[a-z]/.test(w) ? w.replace(/[0@41|3579]/g, (c) => LEET[c] ?? c) : w))
    .replace(/(?<=[a-z])!(?=[a-z])/g, "i"); // un « ! » en fin de phrase reste de la ponctuation
}

/** Formules courtes entre $ sans mot (« $PC = PD$ ») : ce sont des noms de points, pas des insultes. */
const stripFormulas = (s: string) => s.replace(/\bas pd\b|\bpd\.(?=[a-z_])/g, " ").replace(/\b(pc|pa|pb)\b(.{0,40}?)\bpd\b/g, "$1$2 ").replace(/\$[^$\n]{0,60}\$/g, (m) => (/[a-z]{3}/.test(m.replace(/\\[a-z]+/g, "")) ? m : " "));

/**
 * Dans les seuls mots étirés (trois fois la même lettre ou plus), les répétitions sont ramenées à une seule
 * (« connnnard » → « conard »). Un mot écrit normalement n'est jamais touché : « succès » ne devient pas une insulte.
 */
export const squeeze = (s: string) => s.replace(/[a-z]+/g, (w) => (/(.)\1\1/.test(w) ? w.replace(/(.)\1+/g, "$1") : w));

const INSULTS = [
  "connard", "connasse", "conard", "conasse", "con", "conne", "salope", "salaud", "pute", "putain", "encule", "enculer",
  "batard", "batarde", "fdp", "ntm", "tg", "ta gueule", "nique", "niquer", "merde", "debile", "abruti", "abrutie", "cretin",
  "cretine", "idiot", "idiote", "imbecile", "tocard", "bouffon", "bouffonne", "pd", "pede", "tapette", "gouine",
  "negre", "bougnoule", "youpin", "sale arabe", "sale noir", "sale juif", "sale blanc", "grosse vache", "gros porc",
  "suicide toi", "va mourir", "creve", "bite", "couille", "chatte", "cul", "porno", "nude", "nudes",
  "nigga", "niga", "nigger", "negro", "negresse", "bamboula", "bicot", "chinetoque", "raton", "feuj", "youtre",
  "tarlouze", "tafiole", "sale pedale", "grosse pedale", "travelo", "trisomique", "mongol", "mongolien", "un attarde", "une attardee", "sale attarde", "attarde mental", "handicape de merde",
  "pouffiasse", "petasse", "grognasse", "trainee", "catin", "fils de pute", "nique ta mere", "ta mere la pute", "va te faire foutre",
  "branleur", "branleuse", "trou du cul", "trouduc", "couillon", "chier", "chiant", "bordel", "zob", "teub", "sucer", "suce",
  "konard", "konnard", "enkule", "nik", "niker", "nik ta mere", "salot", "tepu", "gogol", "boloss", "bolos", "kassos", "cassos",
  "je vais te tuer", "je vais te defoncer", "pends toi", "kill yourself", "heil hitler", "sieg heil", "white power", "mort aux",
  "fuck", "fucking", "shit", "bitch", "asshole", "dick", "pussy", "whore", "slut", "cunt", "faggot", "kys",
];
/** Lettres isolées séparées pour passer le filtre (« c.o.n.n.a.r.d », « s a l o p e », « s🔥a🔥l… ») : on les recolle. */
const unspace = (s: string) => s.replace(/(?<![a-z])(?:[a-z][^a-z0-9]{1,3}){2,}[a-z](?![a-z])/g, (m) => m.replace(/[^a-z]+/g, ""));
/** Entre les mots d'une expression : espaces, ponctuation ou rien (« sale.noir », « filsdepute »). */
const pattern = (words: string[]) => new RegExp(`(^|[^a-z])(${words.map((w) => w.replace(/ /g, "[^a-z0-9]{0,3}")).join("|")})s?($|[^a-z])`);
const INSULT_RE = pattern(INSULTS);
/** Les mêmes mots sans lettres doublées, comparés aux seuls textes étirés (« couuuille »). « niger » est un pays. */
const SQUEEZED_RE = pattern([...new Set(INSULTS.map((w) => w.replace(/(.)\1+/g, "$1")))].filter((w) => w.length >= 4 && w !== "niger"));
/** Une fois les lettres recollées, les sigles très courts sont ignorés : « les points P, D » n'est pas une insulte. */
const GLUED_RE = pattern(INSULTS.filter((w) => w.length >= 4));
/** Deux sigles sans ambiguïté, reconnus même lettre par lettre (« f.d.p »). */
const SPELLED_RE = /(^|[^a-z])(f[^a-z0-9]{1,3}d[^a-z0-9]{1,3}p|n[^a-z0-9]{1,3}t[^a-z0-9]{1,3}m)($|[^a-z])/;
const STRETCHED_RE = /(^|[^a-z])n+i+g{2,}(a+|e+r+)s?($|[^a-z])/;
/** Injures racistes et homophobes les plus graves : cherchées aussi avec « l » pour « i » et coupées en deux (« nig ger »). */
const WORST = new Set(["nigger", "nigga", "bougnoule", "youpin", "bamboula", "chinetoque", "faggot", "negresse"]);
const WORST_RE = pattern([...WORST]);

/** Un mot interdit s'y trouve-t-il, écrit normalement, avec des lettres étirées, maquillées ou séparées ? */
function hasInsult(text: string): boolean {
  // Deux lectures : chiffres lus comme des lettres (« n1gga »), ou ignorés (« connard123 »).
  for (const flat of [unleet(text), text.replace(/\d+/g, " ")]) {
    const found = (t: string) => {
      const tight = squeeze(t);
      return INSULT_RE.test(t) || STRETCHED_RE.test(t) || SPELLED_RE.test(t) || (tight !== t && (INSULT_RE.test(tight) || SQUEEZED_RE.test(tight)));
    };
    if (found(flat)) return true;
    const glued = unspace(flat);
    if (glued !== flat && (GLUED_RE.test(glued) || STRETCHED_RE.test(glued) || GLUED_RE.test(squeeze(glued)))) return true;
    if (WORST_RE.test(glued.replace(/l/g, "i"))) return true;
    const words = glued.split(/[^a-z]+/).filter(Boolean);
    if (words.some((w, i) => i > 0 && WORST.has(words[i - 1] + w))) return true;
  }
  return false;
}

const EMAIL_RE = /[a-z0-9._%+-]+\s*(@|[([]\s*(at|arobase)\s*[)\]]|\barobase\b|\bat\b(?=.{0,30}\bdot\b))\s*[a-z0-9-]+\s*(\.|[([]?\s*\b(point|dot)\b\s*[)\]]?)\s*[a-z]{2,}/i;
const URL_RE = /(h(tt|xx)ps?:\/\/|\bwww\s*\.)\s*\S+|\b[a-z0-9-]{2,}\.(com|fr|net|org|io|gg|me|tv|app|xyz|be|ch|co)\b|\bpoint\s+(com|net|fr)\b|\b(gmail|hotmail|yahoo|outlook|icloud)\b/i;
/** Numéro de téléphone français (06 12 34 56 78, +33 6…, 06/12/34…) ou toute suite de 9 chiffres et plus. */
const PHONE_RE = /(\+33|0033|\b[0o])\s*[1-9](?:(?:[\s./_-]*|,)\d{2}){4}\b|(?<![\d,.])(?![1-9]\d*000(?!\d))(?!(\d)\2{8})\d(?:\s?\d){8,}(?![,.]?\d)/;
/** Numéro dicté en toutes lettres (« zéro six douze trente… ») : un zéro, puis au moins quatre autres nombres à la suite. */
const NUMBER_WORD = "(?:zero|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingts?|trente|quarante|cinquante|soixante|et)";
const SPOKEN_PHONE_RE = new RegExp(`\\bzero[\\s,.-]+(?:un|deux|trois|quatre|cinq|six|sept|huit|neuf)\\b(?:[\\s,.-]+${NUMBER_WORD}\\b){4,}`);
// Compter « zéro, un, deux, trois, quatre, cinq » n'est pas dicter un numéro : il faut aussi un nombre de 10 ou plus.
const hasSpokenPhone = (s: string) => /\b(dix|onze|douze|treize|quatorze|quinze|seize|vingts?|trente|quarante|cinquante|soixante)\b/.test(SPOKEN_PHONE_RE.exec(s)?.[0] ?? "");
const SOCIAL_RE = /\b(snap(chat)?|insta(gram)?|tik\s?tok|discord|whatsapp|telegram|messenger|facebook|skype|twitch|kik)\b/i;
const HANDLE_RE = /(^|\s)@([a-z0-9._]{3,}|\s(?=[a-z._]*[0-9])[a-z0-9._]{3,})/i; // « result @ base » en Python n'est pas un pseudo
const MEETUP_RE = /\b(ajoute[- ]moi|add me|viens en (prive|mp|dm)|viens chez (moi|nous)|en mp\b|(viens|parle[- ]moi|ecris[- ]moi|envoie[- ]moi)\b.{0,20}\b(mp|dm)\b|mon (numero|num|tel|06|07|mail|sc|ig|ytb|pseudo)\b|ton (numero|num|tel|06|07|adresse|snap|insta)\b|pseudo (roblox|fortnite|minecraft)|(roblox|fortnite|minecraft) pseudo|ytb\b|j ?'? ?habite|(tu habites|t'habites) ou|ou (tu habites|t'habites)|mon adresse|on se (voit|retrouve) (a|au|apres|devant|chez|ou|quand|demain|ce soir)\b|rdv (devant|chez|a la sortie)|envoie([- ]moi)? (une |des |ta |tes )?photos?|rejoins[- ]moi|(moi|viens|ajoute) sur snp\b)/i;

export type ForumFilterIssue = "contact" | "insulte";

/** null si le texte peut être publié, sinon la raison du refus. */
export function forumTextIssue(text: string): ForumFilterIssue | null {
  if (!text) return null;
  const plain = normalize(text);
  const flat = unleet(plain);
  // Coordonnées cherchées sur le texte d'origine ET remis au propre (chiffres « fantaisie », caractères invisibles,
  // et sans aucun espace quand il y a une arobase : « l e a @ g m a i l . c o m »).
  const forms = [text, plain, ...(plain.includes("@") && /(?<!\S)(\S ){5}/.test(plain) ? [plain.replace(/\s+/g, "")] : [])];
  // Les grands nombres écrits par tranches (« 150 000 000 000 ») sont des maths, pas des numéros.
  const withoutBigNumbers = (t: string) => t.replace(/(?<![\d+])[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3}){2,}(?!\d)/g, " ");
  if (forms.some((t) => EMAIL_RE.test(t) || URL_RE.test(t) || HANDLE_RE.test(t)) || [text, plain].some((t) => PHONE_RE.test(withoutBigNumbers(t)))) return "contact";
  if (hasSpokenPhone(plain) || SOCIAL_RE.test(flat) || SOCIAL_RE.test(unspace(flat)) || MEETUP_RE.test(plain) || MEETUP_RE.test(flat)) return "contact";
  if (hasInsult(stripFormulas(plain))) return "insulte";
  return null;
}

export const FORUM_FILTER_MESSAGE: Record<ForumFilterIssue, string> = {
  contact: "Pour la sécurité de tous, on ne partage pas de coordonnées ici : pas d'e-mail, de numéro, de lien ni de pseudo d'un autre réseau. Retire-les pour publier.",
  insulte: "Ce message contient des mots qui ne respectent pas les règles du forum. Reformule-le pour publier.",
};
