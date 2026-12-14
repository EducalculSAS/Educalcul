/**
 * Catalogue de RÉFÉRENCE des modèles JSON téléchargeables (voir `jsonTemplates.ts`).
 *
 * FIGURES : uniquement EduFig, le format des figures d'Educalcul. Chaque entrée est un exemple juste et complet, avec
 * un champ `_commentaire` qui explique chaque réglage (le JSON n'a pas de vrais commentaires ; tout champ qui commence
 * par `_` est ignoré à l'import). On copie l'entrée voulue (sans les `_commentaire`, ou avec : ils sont ignorés) :
 *   - dans un cours : comme bloc de "blocks" ;
 *   - dans un exercice ou un quiz : dans le champ "figure" de la question.
 *
 * Les seuls autres blocs documentés sont les blocs de texte d'un cours et les tableaux (ce ne sont pas des figures).
 */

export const FIGURE_CATALOG_COMMENT =
  "Blocs de texte et tableaux (les figures sont dans \"_figures\"). Copie l'entrée voulue ; ce catalogue est ignoré à l'import.";

type Entry = { _commentaire: string; type: "edufig"; fig: Record<string, unknown> };
const fig = (comment: string, f: Record<string, unknown>): Entry => ({ _commentaire: comment, type: "edufig", fig: f });

/**
 * Toutes les figures EduFig, rangées par famille. Chaque famille a son `_commentaire` ; chaque exemple aussi.
 * Le moteur dessine à l'échelle et vérifie la figure contre l'énoncé (longueurs, angles, angle droit).
 */
export const EDUFIG_GUIDE = {
  _lire_moi:
    "FIGURES : une figure s'écrit {\"type\":\"edufig\",\"fig\":{...}}. \"fig\" décrit la figure par ses DONNÉES (longueurs, angles, valeurs), jamais par un dessin : le site la dessine à l'échelle, en clair comme en sombre. " +
    "Le champ \"kind\" choisit le type. Les nombres de la figure sont EXACTEMENT ceux de l'énoncé (AB = 5 cm dans l'énoncé → AB : 5 dans la figure) : une figure qui contredit l'énoncé est signalée. " +
    "Les champs \"_commentaire\" sont des explications, ignorés à l'import.",
  _options_communes: {
    _commentaire:
      "Valables pour toutes les figures, à côté de \"kind\" : \"caption\" (légende sous la figure), \"size\" (\"s\" petite, \"m\" moyenne par défaut, \"l\" grande), " +
      "\"alt\" (description lue par les lecteurs d'écran, sinon générée), \"interactive\": true (géométrie : l'élève déplace les points marqués \"free\": true). " +
      "Couleurs (\"tone\") : ink (bleu nuit, par défaut), accent (or), blue, green, red, gray. " +
      "FOND QUADRILLÉ : seulement quand il sert (lire des coordonnées, compter des carreaux, transformation sur quadrillage) : \"grid\": true en géométrie ; un repère est quadrillé par défaut (\"grid\": false pour un fond uni).",
  },

  triangles: {
    _commentaire:
      "Étape {\"op\":\"triangle\"} : \"names\" (3 sommets), \"lengths\" (côtés : \"AB\", \"BC\", \"AC\", dans n'importe quel ordre de lettres), \"angles\" (en degrés, par sommet), \"right\" (sommet de l'angle droit, codé automatiquement). " +
      "Trois données suffisent ; un triangle impossible ou contradictoire est refusé avec une explication. Options : \"base\" (côté posé en bas, ex. \"BC\"), \"rotate\" (degrés), \"flip\": true (symétrique). " +
      "Dans \"items\", {\"type\":\"segment\",\"from\":\"A\",\"to\":\"B\",\"label\":true} écrit la longueur calculée avec \"unit\" ; \"label\":\"?\" marque l'inconnue ; \"label\":\"x\" écrit ce texte.",
    triangle_rectangle: fig("Triangle rectangle en B, deux côtés de l'angle droit donnés, hypoténuse inconnue (Pythagore).", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "triangle", names: ["A", "B", "C"], right: "B", lengths: { AB: 5, BC: 12 } }],
      items: [{ type: "segment", from: "A", to: "B", label: true }, { type: "segment", from: "B", to: "C", label: true }, { type: "segment", from: "A", to: "C", label: "?" }],
    }),
    reciproque_pythagore: fig("Trois côtés, SANS \"right\" : l'élève doit démontrer que le triangle est rectangle (réciproque).", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "triangle", names: ["E", "F", "G"], lengths: { EF: 6, FG: 8, EG: 10 } }],
      items: [{ type: "segment", from: "E", to: "F", label: true }, { type: "segment", from: "F", to: "G", label: true }, { type: "segment", from: "E", to: "G", label: true }],
    }),
    deux_cotes_angle_compris: fig("Deux côtés et l'angle compris. {\"type\":\"angle\",\"points\":[\"B\",\"A\",\"C\"]} = angle BAC (le sommet au milieu).", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "triangle", names: ["A", "B", "C"], lengths: { AB: 6, AC: 5 }, angles: { A: 40 } }],
      items: [{ type: "angle", points: ["B", "A", "C"], label: "40°" }, { type: "segment", from: "A", to: "B", label: true }, { type: "segment", from: "A", to: "C", label: true }],
    }),
    un_cote_deux_angles: fig("Un côté et deux angles : la somme des angles se lit sur la figure. \"label\": true sur un angle écrit sa mesure calculée.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "triangle", names: ["R", "S", "T"], lengths: { RS: 7 }, angles: { R: 50, S: 65 } }],
      items: [{ type: "angle", points: ["S", "R", "T"], label: "50°" }, { type: "angle", points: ["R", "S", "T"], label: "65°" }, { type: "angle", points: ["R", "T", "S"], label: "?" }],
    }),
    triangle_isocele: fig("Isocèle en A : \"equal\" code les côtés de même longueur (\"marks\": 1, 2 ou 3 traits).", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "triangle", names: ["A", "B", "C"], lengths: { AB: 5, AC: 5, BC: 6 }, base: "BC" }],
      items: [{ type: "equal", segments: [["A", "B"], ["A", "C"]] }, { type: "segment", from: "B", to: "C", label: true }],
    }),
    trigonometrie: fig("Triangle rectangle + un angle aigu + un côté : cosinus, sinus, tangente.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "triangle", names: ["A", "B", "C"], right: "B", lengths: { AB: 6 }, angles: { A: 35 } }],
      items: [{ type: "angle", points: ["C", "A", "B"], label: "35°" }, { type: "segment", from: "A", to: "B", label: true }, { type: "segment", from: "B", to: "C", label: "?" }],
    }),
    triangle_par_angles: fig("Seulement des angles : forme juste, taille libre (aucune longueur n'est écrite).", {
      kind: "geometry",
      steps: [{ op: "triangle", names: ["A", "B", "C"], angles: { A: 70, B: 45 } }],
      items: [{ type: "angle", points: ["B", "A", "C"], label: "70°" }, { type: "angle", points: ["A", "B", "C"], label: "45°" }, { type: "angle", points: ["A", "C", "B"], label: "?" }],
    }),
  },

  quadrilateres_polygones_cercles: {
    _commentaire:
      "Étapes : {\"op\":\"rectangle\",\"width\",\"height\"}, {\"op\":\"square\",\"side\"}, {\"op\":\"parallelogram\",\"base\",\"side\",\"angle\"}, {\"op\":\"rhombus\",\"side\",\"angle\"}, " +
      "{\"op\":\"trapezoid\",\"base\",\"top\",\"height\",\"offset\"}, {\"op\":\"regular\",\"names\",\"side\"}, {\"op\":\"circle\",\"center\",\"radius\"}. \"names\" donne les sommets dans l'ordre (sens inverse des aiguilles d'une montre). " +
      "Chaque forme se dessine et se colorie d'elle-même ; \"draw\": false la construit sans la tracer (pour n'en garder que des points).",
    rectangle: fig("Rectangle 8 × 5 avec ses angles droits codés ({\"type\":\"right\",\"points\":[\"D\",\"A\",\"B\"]} = angle droit en A).", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "rectangle", names: ["A", "B", "C", "D"], width: 8, height: 5 }],
      items: [{ type: "segment", from: "A", to: "B", label: true }, { type: "segment", from: "B", to: "C", label: true }, { type: "right", points: ["D", "A", "B"] }, { type: "segment", from: "A", to: "C", dashed: true, label: "?" }],
    }),
    carre: fig("Carré de côté 4 ; \"equal\" code les quatre côtés égaux.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "square", names: ["E", "F", "G", "H"], side: 4 }],
      items: [{ type: "segment", from: "E", to: "F", label: true }, { type: "equal", segments: [["E", "F"], ["F", "G"], ["G", "H"], ["H", "E"]] }, { type: "right", points: ["H", "E", "F"] }],
    }),
    parallelogramme: fig("Parallélogramme : base, côté, angle en A (degrés).", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "parallelogram", names: ["A", "B", "C", "D"], base: 7, side: 4, angle: 60 }],
      items: [{ type: "segment", from: "A", to: "B", label: true }, { type: "segment", from: "A", to: "D", label: true }, { type: "angle", points: ["B", "A", "D"], label: "60°" }],
    }),
    losange: fig("Losange de côté 5 et d'angle 70° en A, diagonales en pointillés.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "rhombus", names: ["A", "B", "C", "D"], side: 5, angle: 70 }],
      items: [{ type: "equal", segments: [["A", "B"], ["B", "C"], ["C", "D"], ["D", "A"]] }, { type: "segment", from: "A", to: "C", dashed: true }, { type: "segment", from: "B", to: "D", dashed: true }],
    }),
    trapeze: fig("Trapèze : grande base, petite base, hauteur ; \"offset\" décale la petite base vers la droite.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "trapezoid", names: ["A", "B", "C", "D"], base: 9, top: 5, height: 4, offset: 1 }],
      items: [{ type: "segment", from: "A", to: "B", label: true }, { type: "segment", from: "D", to: "C", label: true }],
    }),
    polygone_regulier: fig("Hexagone régulier : \"names\" donne autant de sommets que de côtés.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "regular", names: ["A", "B", "C", "D", "E", "F"], side: 3 }],
      items: [{ type: "segment", from: "A", to: "B", label: true }, { type: "equal", segments: [["A", "B"], ["B", "C"], ["C", "D"], ["D", "E"], ["E", "F"], ["F", "A"]] }],
    }),
    cercle: fig("Cercle de centre O (le centre est marqué d'une croix). {\"op\":\"onCircle\"} place un point du cercle (\"angle\" en degrés depuis l'horizontale).", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "circle", center: "O", radius: 3 }, { op: "onCircle", name: "A", center: "O", radius: 3, angle: 35 }, { op: "onCircle", name: "B", center: "O", radius: 3, angle: 200 }, { op: "onCircle", name: "C", center: "O", radius: 3, angle: 20 }],
      items: [{ type: "segment", from: "O", to: "A", label: true }, { type: "segment", from: "B", to: "C", tone: "accent", label: "diamètre ?" }],
    }),
  },

  constructions: {
    _commentaire:
      "Points construits à partir des précédents : {\"op\":\"point\",\"name\",\"x\",\"y\"} (coordonnées libres ; \"free\": true = déplaçable si la figure est \"interactive\"), " +
      "{\"op\":\"midpoint\",\"name\",\"of\":[A,B]}, {\"op\":\"onSegment\",\"name\",\"from\",\"to\",\"distance\"} (ou \"t\" : 0 = from, 1 = to), " +
      "{\"op\":\"foot\",\"name\",\"from\",\"line\":[B,C]} (pied de la perpendiculaire), {\"op\":\"intersection\",\"name\",\"lines\":[[A,B],[C,D]]}. " +
      "Un point cité dans \"items\" doit d'abord être construit ici, sinon il est signalé.",
    points_et_segments: fig("Figure libre par coordonnées, sur quadrillage (utile ici pour lire les coordonnées).", {
      kind: "geometry", unit: "cm", grid: true,
      steps: [{ op: "point", name: "A", x: 0, y: 0 }, { op: "point", name: "B", x: 6, y: 0 }, { op: "point", name: "C", x: 4, y: 3 }],
      items: [{ type: "polygon", points: ["A", "B", "C"] }, { type: "segment", from: "A", to: "B", label: true }],
    }),
    milieu_et_mediane: fig("Milieu I de [BC] et médiane [AI] ; \"equal\" code BI = IC.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "triangle", names: ["A", "B", "C"], lengths: { AB: 5, AC: 6, BC: 7 }, base: "BC" }, { op: "midpoint", name: "I", of: ["B", "C"] }],
      items: [{ type: "segment", from: "A", to: "I", tone: "accent" }, { type: "equal", segments: [["B", "I"], ["I", "C"]] }],
    }),
    hauteur: fig("Hauteur issue de A : H est le pied de la perpendiculaire à (BC) ; angle droit codé en H.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "triangle", names: ["A", "B", "C"], lengths: { AB: 5, AC: 6, BC: 8 }, base: "BC" }, { op: "foot", name: "H", from: "A", line: ["B", "C"] }],
      items: [{ type: "segment", from: "A", to: "H", tone: "accent", dashed: true, label: "h" }, { type: "right", points: ["A", "H", "C"] }],
    }),
    point_sur_segment: fig("M sur [AB] à 2 cm de A.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "point", name: "A", x: 0, y: 0 }, { op: "point", name: "B", x: 7, y: 0 }, { op: "onSegment", name: "M", from: "A", to: "B", distance: 2 }],
      items: [{ type: "segment", from: "A", to: "B" }, { type: "segment", from: "A", to: "M", label: true }, { type: "points", names: ["M"], tone: "red" }],
    }),
    intersection: fig("Intersection I des droites (AC) et (BD) : les diagonales d'un quadrilatère.", {
      kind: "geometry",
      steps: [{ op: "point", name: "A", x: 0, y: 0 }, { op: "point", name: "B", x: 6, y: 0 }, { op: "point", name: "C", x: 5, y: 4 }, { op: "point", name: "D", x: 1, y: 3 }, { op: "intersection", name: "I", lines: [["A", "C"], ["B", "D"]] }],
      items: [{ type: "polygon", points: ["A", "B", "C", "D"] }, { type: "segment", from: "A", to: "C", dashed: true }, { type: "segment", from: "B", to: "D", dashed: true }],
    }),
    thales: fig("Thalès : triangle ABC, M sur (AB) avec AM donné, N sur (AC) tel que (MN) // (BC). \"BC\" est facultatif.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "thales", names: ["A", "B", "C", "M", "N"], AB: 6, AC: 7.5, BC: 5, AM: 2.4 }],
      items: [{ type: "segment", from: "A", to: "M", label: true }, { type: "segment", from: "M", to: "N", label: "?" }, { type: "segment", from: "B", to: "C", label: true }],
    }),
    thales_papillon: fig("Configuration papillon : \"butterfly\": true place M et N de l'autre côté de A.", {
      kind: "geometry", unit: "cm",
      steps: [{ op: "thales", names: ["A", "B", "C", "M", "N"], AB: 5, AC: 4, BC: 6, AM: 2.5, butterfly: true }],
      items: [{ type: "segment", from: "A", to: "M", label: true }, { type: "segment", from: "M", to: "N", label: "?" }, { type: "segment", from: "B", to: "C", label: true }],
    }),
  },

  transformations: {
    _commentaire:
      "{\"op\":\"image\",\"map\":{\"A\":\"A'\",...},\"transform\":{...},\"polygon\":true} construit les images des points (et trace le polygone image). " +
      "\"transform\" : {\"type\":\"symmetryLine\",\"line\":[P,Q]}, {\"type\":\"symmetryPoint\",\"center\":\"O\"}, {\"type\":\"rotation\",\"center\":\"O\",\"angle\":90} (degrés, sens direct), " +
      "{\"type\":\"translation\",\"from\":\"U\",\"to\":\"V\"}, {\"type\":\"homothety\",\"center\":\"O\",\"k\":2}. Le quadrillage aide souvent ici.",
    symetrie_axiale: fig("Symétrie d'axe (d), sur quadrillage. {\"type\":\"line\",\"through\":[P,Q],\"label\":\"(d)\"} trace la droite entière.", {
      kind: "geometry", grid: true,
      steps: [{ op: "point", name: "P", x: 4, y: -1 }, { op: "point", name: "Q", x: 4, y: 5 }, { op: "point", name: "A", x: 0, y: 0 }, { op: "point", name: "B", x: 2, y: 0 }, { op: "point", name: "C", x: 1, y: 3 }, { op: "image", map: { A: "A'", B: "B'", C: "C'" }, transform: { type: "symmetryLine", line: ["P", "Q"] }, polygon: true }],
      items: [{ type: "polygon", points: ["A", "B", "C"] }, { type: "line", through: ["P", "Q"], tone: "accent", label: "(d)" }],
      hideLabels: ["P", "Q"],
    }),
    symetrie_centrale: fig("Symétrie de centre O.", {
      kind: "geometry", grid: true,
      steps: [{ op: "point", name: "O", x: 0, y: 0 }, { op: "point", name: "A", x: 1, y: 1 }, { op: "point", name: "B", x: 3, y: 1 }, { op: "point", name: "C", x: 2, y: 3 }, { op: "image", map: { A: "A'", B: "B'", C: "C'" }, transform: { type: "symmetryPoint", center: "O" }, polygon: true }],
      items: [{ type: "polygon", points: ["A", "B", "C"] }, { type: "segment", from: "A", to: "A'", dashed: true, tone: "gray" }],
    }),
    rotation: fig("Rotation de centre O et d'angle 90°.", {
      kind: "geometry", grid: true,
      steps: [{ op: "point", name: "O", x: 0, y: 0 }, { op: "point", name: "A", x: 2, y: 0 }, { op: "point", name: "B", x: 4, y: 0 }, { op: "point", name: "C", x: 3, y: 2 }, { op: "image", map: { A: "A'", B: "B'", C: "C'" }, transform: { type: "rotation", center: "O", angle: 90 }, polygon: true }],
      items: [{ type: "polygon", points: ["A", "B", "C"] }, { type: "angle", points: ["A", "O", "A'"], label: "90°" }],
    }),
    translation: fig("Translation qui transforme U en V ; {\"type\":\"vector\"} trace la flèche.", {
      kind: "geometry", grid: true,
      steps: [{ op: "point", name: "U", x: 0, y: 3 }, { op: "point", name: "V", x: 3, y: 4 }, { op: "point", name: "A", x: 0, y: 0 }, { op: "point", name: "B", x: 2, y: 0 }, { op: "point", name: "C", x: 1, y: 2 }, { op: "image", map: { A: "A'", B: "B'", C: "C'" }, transform: { type: "translation", from: "U", to: "V" }, polygon: true }],
      items: [{ type: "polygon", points: ["A", "B", "C"] }, { type: "vector", from: "U", to: "V", tone: "accent" }],
    }),
    homothetie: fig("Homothétie de centre O et de rapport 2 (agrandissement) ; k négatif retourne la figure.", {
      kind: "geometry",
      steps: [{ op: "point", name: "O", x: 0, y: 0 }, { op: "point", name: "A", x: 1, y: 1 }, { op: "point", name: "B", x: 3, y: 1 }, { op: "point", name: "C", x: 2, y: 2.5 }, { op: "image", map: { A: "A'", B: "B'", C: "C'" }, transform: { type: "homothety", center: "O", k: 2 }, polygon: true }],
      items: [{ type: "polygon", points: ["A", "B", "C"] }, { type: "ray", from: "O", through: "B'", tone: "gray", dashed: true }],
    }),
  },

  elements_de_dessin: {
    _commentaire:
      "Tout ce qu'on peut tracer dans \"items\" d'une figure geometry : segment (from, to, label, dashed, tone), line (through, label), ray (from, through), vector (from, to, label), " +
      "circle (center, radius ou through, fill, dashed), polygon (points, fill, dashed), angle (points [A,B,C] = angle ABC, label, marks 1 à 3), right (angle droit codé), " +
      "equal (segments de même longueur, marks 1 à 3), points (names, tone), text (at, text, dx, dy). \"hideLabels\": [\"P\"] cache le nom d'un point. " +
      "Les noms et longueurs se placent seuls sans toucher les traits.",
    angles_egaux_et_paralleles: fig("Deux droites parallèles coupées par une sécante : angles alternes-internes codés de la même façon.", {
      kind: "geometry",
      steps: [{ op: "point", name: "A", x: 0, y: 0 }, { op: "point", name: "B", x: 8, y: 0 }, { op: "point", name: "C", x: 0, y: 4 }, { op: "point", name: "D", x: 8, y: 4 }, { op: "point", name: "E", x: 2.5, y: 0 }, { op: "point", name: "F", x: 5.5, y: 4 }],
      items: [{ type: "line", through: ["A", "B"], label: "(d)" }, { type: "line", through: ["C", "D"], label: "(d')" }, { type: "line", through: ["E", "F"], tone: "gray" }, { type: "angle", points: ["B", "E", "F"], label: true, marks: 1 }, { type: "angle", points: ["C", "F", "E"], label: true, marks: 1 }],
      hideLabels: ["A", "B", "C", "D"],
    }),
    cercle_par_un_point: fig("Cercle de centre O passant par A ({\"type\":\"circle\",\"through\":\"A\"}), texte libre placé près d'un point.", {
      kind: "geometry",
      steps: [{ op: "point", name: "O", x: 0, y: 0 }, { op: "point", name: "A", x: 3, y: 1 }],
      items: [{ type: "circle", center: "O", through: "A", fill: true, tone: "blue" }, { type: "segment", from: "O", to: "A", label: "r" }, { type: "text", at: "O", text: "centre", dy: -18, tone: "gray" }],
    }),
  },

  repere_et_courbes: {
    _commentaire:
      "{\"kind\":\"graph\"} : \"x\":[min,max] (obligatoire), \"y\":[min,max] (sinon calculé), \"xStep\"/\"yStep\" (graduations), \"xLabel\"/\"yLabel\" (noms des axes), \"grid\" (quadrillé par défaut, false pour un fond uni). " +
      "\"curves\" : {\"expr\":\"2x - 1\" (notation usuelle : x^2, sqrt(x), 3/(x+1)), \"name\":\"f\" (écrit 𝒞f), \"domain\":[a,b], \"dashed\", \"tone\"}. " +
      "\"points\" : {\"x\",\"y\",\"name\",\"guides\": true (pointillés vers les axes)}. \"segments\" : {\"from\":[x,y],\"to\":[x,y],\"arrow\": true, \"dashed\"}.",
    fonction_affine: fig("Droite d'une fonction affine et un point lu avec ses pointillés.", {
      kind: "graph", x: [-3, 4],
      curves: [{ expr: "2x - 1", name: "f" }],
      points: [{ x: 2, y: 3, name: "A", guides: true }],
    }),
    deux_courbes: fig("Parabole et droite : lecture des points d'intersection ; domaine limité pour g.", {
      kind: "graph", x: [-3, 3], y: [-2, 6],
      curves: [{ expr: "x^2", name: "f" }, { expr: "x + 2", name: "g", domain: [-2.5, 3], dashed: true }],
      points: [{ x: -1, y: 1, name: "B" }, { x: 2, y: 4, name: "C" }],
    }),
    repere_sans_quadrillage: fig("Repère à fond uni (\"grid\": false) avec un vecteur tracé par segment fléché.", {
      kind: "graph", x: [-1, 6], y: [-1, 5], grid: false,
      segments: [{ from: [1, 1], to: [4, 3], arrow: true, tone: "accent" }],
      points: [{ x: 1, y: 1, name: "A" }, { x: 4, y: 3, name: "B" }],
    }),
    nuage_de_points: fig("Nuage de points (statistiques à deux variables) et droite d'ajustement en pointillés.", {
      kind: "graph", x: [0, 7], xLabel: "heures", yLabel: "note",
      curves: [{ expr: "0.9x + 1.5", tone: "accent", dashed: true }],
      points: [{ x: 1, y: 2.5, tone: "blue" }, { x: 2, y: 3.2, tone: "blue" }, { x: 3, y: 4.6, tone: "blue" }, { x: 4, y: 5, tone: "blue" }, { x: 5, y: 6.2, tone: "blue" }],
    }),
  },

  droite_graduee: {
    _commentaire:
      "{\"kind\":\"numberline\"} : \"min\", \"max\", \"step\" (pas des graduations), \"minor\" (petites graduations par intervalle), \"labels\" (\"all\", \"ends\" = seulement les bornes et 0, \"none\"). " +
      "\"points\" : {\"value\",\"name\",\"tone\"} ; les noms trop proches passent en quinconce. \"intervals\" : {\"from\",\"to\",\"closedFrom\",\"closedTo\"} (crochets fermés par défaut).",
    abscisses: fig("Placer des points d'abscisses données.", {
      kind: "numberline", min: -3, max: 5, step: 1, minor: 2,
      points: [{ value: -2.5, name: "A" }, { value: 1.5, name: "B" }, { value: 4, name: "C" }],
    }),
    intervalle: fig("Intervalle [-1 ; 3[ : fermé en -1, ouvert en 3.", {
      kind: "numberline", min: -3, max: 5, step: 1,
      intervals: [{ from: -1, to: 3, closedFrom: true, closedTo: false }],
    }),
  },

  statistiques: {
    _commentaire:
      "{\"kind\":\"bar\"} : \"categories\" + \"values\" (même nombre), \"xLabel\", \"yLabel\", \"joined\": true (histogramme), \"tone\". " +
      "{\"kind\":\"pie\"} : \"items\":[{\"label\",\"value\"}], \"percent\" (pourcentages, par défaut ; false = valeurs). " +
      "{\"kind\":\"linechart\"} : \"labels\" (abscisses) + \"series\":[{\"name\",\"values\",\"tone\"}]. " +
      "{\"kind\":\"boxplot\"} : \"min\", \"q1\", \"median\", \"q3\", \"max\", \"axis\":[a,b], \"step\", \"label\".",
    diagramme_en_barres: fig("Effectifs par modalité.", { kind: "bar", categories: ["Bus", "Vélo", "À pied", "Voiture"], values: [12, 8, 5, 3], yLabel: "Effectif" }),
    histogramme: fig("Classes de valeurs : barres jointives.", { kind: "bar", categories: ["[0;5[", "[5;10[", "[10;15[", "[15;20]"], values: [2, 8, 7, 3], yLabel: "Effectif", xLabel: "Notes", joined: true }),
    diagramme_circulaire: fig("Répartition en pourcentages.", { kind: "pie", items: [{ label: "Bus", value: 10 }, { label: "Vélo", value: 6 }, { label: "À pied", value: 4 }] }),
    courbe_evolution: fig("Deux séries comparées dans le temps.", { kind: "linechart", labels: ["2021", "2022", "2023", "2024"], series: [{ name: "Ventes", values: [3, 5, 4, 7] }, { name: "Achats", values: [2, 3, 5, 6] }], yLabel: "milliers" }),
    diagramme_en_boite: fig("Diagramme en boîte : quartiles et médiane sur un axe gradué.", { kind: "boxplot", min: 4, q1: 8, median: 11, q3: 14, max: 19, axis: [0, 20], step: 2, label: "Notes sur 20" }),
  },

  probabilites: {
    _commentaire:
      "{\"kind\":\"tree\"} : \"branches\":[{\"label\",\"p\" (écrite sur la branche),\"children\"}] (4 niveaux au plus). " +
      "{\"kind\":\"venn\"} : \"sets\" (2 ou 3 noms), \"regions\" (texte par zone : A, B, AB, et avec 3 ensembles C, AC, BC, ABC ; \"out\" = hors des ensembles), \"universe\", \"shade\" (zones coloriées). " +
      "{\"kind\":\"urn\"} : \"balls\":[{\"tone\",\"count\",\"label\"}] (tone : red, blue, green, accent = jaune, ink = noir, gray), \"legend\": false cache la légende.",
    arbre_deux_epreuves: fig("Deux tirages sans remise.", {
      kind: "tree",
      branches: [
        { label: "R", p: "3/5", children: [{ label: "R", p: "2/4" }, { label: "B", p: "2/4" }] },
        { label: "B", p: "2/5", children: [{ label: "R", p: "3/4" }, { label: "B", p: "1/4" }] },
      ],
    }),
    venn_deux_ensembles: fig("Effectifs dans chaque zone ; l'intersection est coloriée.", { kind: "venn", sets: ["Sport", "Musique"], regions: { A: "12", B: "8", AB: "5", out: "3" }, universe: "Classe", shade: ["AB"] }),
    venn_trois_ensembles: fig("Trois ensembles A, B, C.", { kind: "venn", sets: ["A", "B", "C"], regions: { A: "4", B: "6", C: "5", AB: "2", AC: "1", BC: "3", ABC: "1", out: "8" }, universe: "Ω" }),
    urne: fig("Urne de 6 boules.", { kind: "urn", balls: [{ tone: "red", count: 3 }, { tone: "blue", count: 2 }, { tone: "green", count: 1 }] }),
    urne_numerotee: fig("Boules numérotées : une entrée par boule avec \"label\".", { kind: "urn", legend: false, balls: [{ tone: "blue", count: 1, label: "1" }, { tone: "blue", count: 1, label: "2" }, { tone: "red", count: 1, label: "3" }, { tone: "red", count: 1, label: "4" }] }),
  },

  trigonometrie_cercle: {
    _commentaire: "{\"kind\":\"trigcircle\"} : \"angles\":[{\"deg\",\"label\" (ex. \"π/3\"),\"tone\"}], \"projections\": true (cosinus et sinus sur les axes), \"remarkable\": true (valeurs remarquables écrites sur le cercle).",
    cercle_trigonometrique: fig("Angle de π/3 avec cosinus et sinus.", { kind: "trigcircle", angles: [{ deg: 60, label: "π/3" }], projections: true }),
    valeurs_remarquables: fig("Toutes les valeurs remarquables, deux angles marqués.", { kind: "trigcircle", angles: [{ deg: 135, label: "3π/4" }, { deg: 330, label: "-π/6" }], remarkable: true }),
  },

  solides: {
    _commentaire:
      "{\"kind\":\"solid\"} en perspective cavalière (arêtes cachées en pointillés). \"shape\" et ses mesures \"dims\" : cube (a), box = pavé (a longueur, b largeur, c hauteur), cylinder (r, h), cone (r, h), " +
      "pyramid (a côté de la base, h hauteur), sphere (r), prism = prisme à base triangulaire (a, h, b longueur). \"names\" : noms des sommets (pavé : 8, pyramide : 5). \"showDims\": false cache les mesures, \"unit\" (cm par défaut).",
    cube: fig("Cube d'arête 4 cm.", { kind: "solid", shape: "cube", dims: { a: 4 } }),
    pave_droit: fig("Pavé droit nommé ABCDEFGH.", { kind: "solid", shape: "box", dims: { a: 5, b: 3, c: 4 }, names: ["A", "B", "C", "D", "E", "F", "G", "H"] }),
    cylindre: fig("Cylindre de rayon 2 et de hauteur 5.", { kind: "solid", shape: "cylinder", dims: { r: 2, h: 5 } }),
    cone: fig("Cône de révolution : la hauteur est l'axe (angle droit codé).", { kind: "solid", shape: "cone", dims: { r: 3, h: 4 } }),
    pyramide: fig("Pyramide à base carrée.", { kind: "solid", shape: "pyramid", dims: { a: 4, h: 5 } }),
    sphere: fig("Boule de rayon 3.", { kind: "solid", shape: "sphere", dims: { r: 3 } }),
    prisme: fig("Prisme droit à base triangulaire.", { kind: "solid", shape: "prism", dims: { a: 4, h: 3, b: 5 } }),
  },

  nombres_et_mesures: {
    _commentaire:
      "{\"kind\":\"fraction\"} : \"shape\" (bar, disc, rect), \"parts\" (parts égales d'une unité), \"shaded\" (parts coloriées ; au-delà de \"parts\", plusieurs unités), \"showFraction\". " +
      "{\"kind\":\"clock\"} : \"hours\", \"minutes\", \"numbers\": false (cadran sans chiffres). {\"kind\":\"gridpaint\"} : \"rows\", \"cols\", \"cells\":[[ligne,colonne],...] ou \"count\" (cases remplies ligne par ligne). " +
      "{\"kind\":\"tape\"} : \"parts\":[{\"label\",\"value\"}] (longueurs proportionnelles), \"total\" (accolade), \"compare\" (deuxième barre). {\"kind\":\"balance\"} : \"left\", \"right\" (objets sur les plateaux), \"heavier\" (left ou right).",
    fraction_barre: fig("3/4 d'une barre.", { kind: "fraction", shape: "bar", parts: 4, shaded: 3, showFraction: true }),
    fraction_disque: fig("5/8 d'un disque.", { kind: "fraction", shape: "disc", parts: 8, shaded: 5 }),
    fraction_superieure_a_un: fig("7/4 : deux unités sont dessinées.", { kind: "fraction", shape: "rect", parts: 4, shaded: 7 }),
    horloge: fig("Il est 3 h 15.", { kind: "clock", hours: 3, minutes: 15 }),
    quadrillage_a_colorier: fig("13 cases sur 40 coloriées (pourcentages, aires).", { kind: "gridpaint", rows: 4, cols: 10, count: 13 }),
    cases_precises: fig("Cases choisies une à une : [ligne, colonne] en partant de 1.", { kind: "gridpaint", rows: 3, cols: 3, cells: [[1, 1], [2, 2], [3, 3]], tone: "blue" }),
    schema_en_barres: fig("Problème : 18 € connus, le reste inconnu, total 45 €.", { kind: "tape", parts: [{ label: "18 €", value: 18 }, { label: "?", value: 27 }], total: "45 €" }),
    schema_comparaison: fig("Comparaison : Léa a 3 fois plus que Tom.", { kind: "tape", parts: [{ label: "Tom", value: 1 }], compare: [{ label: "Léa", value: 3, tone: "blue" }], total: "" }),
    balance: fig("Équation 2x + 3 = 11 modélisée par une balance.", { kind: "balance", left: ["x", "x", "3"], right: ["11"] }),
  },

  programme_de_calcul: {
    _commentaire: "{\"kind\":\"program\"} : \"steps\" (au moins deux étapes, la première et la dernière sont encadrées en or).",
    programme: fig("Programme de calcul en 4 étapes.", { kind: "program", steps: ["Choisir un nombre", "Multiplier par 3", "Ajouter 5", "Écrire le résultat"] }),
  },
};

/** Tous les exemples de figures, à plat (clé « famille.exemple ») : pour les tests et l'aide de l'éditeur. */
export function eduFigExamples(): [string, Entry][] {
  const out: [string, Entry][] = [];
  for (const [family, value] of Object.entries(EDUFIG_GUIDE)) {
    if (family.startsWith("_") || !value || typeof value !== "object") continue;
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (!key.startsWith("_")) out.push([`${family}.${key}`, entry as Entry]);
    }
  }
  return out;
}

/** Tableaux (dans un cours, ou dans le champ "figure" d'une question). */
export const TABLE_BLOCKS: Record<string, unknown> = {
  table: { type: "table", headers: ["x", "f(x)"], rows: [["0", "1"], ["1", "2"], ["2", "5"]] },
  sign_table: {
    type: "sign_table",
    expression: "2x - 4",
    boundaries: ["2"],
    interval_signs: ["negative", "positive"],
    boundary_signs: ["zero"],
    _note: "n bornes → n+1 interval_signs et n boundary_signs. Valeurs : negative | zero | positive | undefined.",
  },
  variation_table: {
    type: "variation_table",
    variable: "x",
    function_name: "f",
    points: ["-\\infty", "0", "+\\infty"],
    values: ["+\\infty", "-1", "+\\infty"],
    directions: ["down", "up"],
    derivative_signs: ["negative", "positive"],
    _note: "points/values même longueur n ; directions et derivative_signs ont n-1 éléments. directions : down | up | constant.",
  },};

/** Blocs de texte d'un cours (titres, paragraphes, encadrés, étapes…). */
const TEXT_BLOCKS: Record<string, unknown> = {
  heading: { type: "heading", level: 3, content: "Titre de section" },
  paragraph: { type: "paragraph", content: "Texte du cours, avec des maths inline si besoin : $x^2 + 1$." },
  display_math: { type: "display_math", latex: "x^2 + y^2 = z^2" },
  list: { type: "list", ordered: false, items: ["Premier point", "Second point"] },
  checklist: { type: "checklist", items: ["Je sais expliquer cette notion avec mes mots.", "Je sais l'appliquer dans un exercice."] },
  callout: { type: "callout", variant: "note", title: "Définition", paragraphs: ["Un nombre premier n'a que deux diviseurs : 1 et lui-même."] },
  steps: {
    type: "steps",
    steps: [
      { title: "Étape 1, isoler le terme", blocks: [{ type: "paragraph", content: "On soustrait $5$ des deux côtés." }] },
      { title: "Étape 2, diviser", blocks: [{ type: "paragraph", content: "On divise par $2$." }] },
    ],
  },
  definition: { type: "definition", term: "Nombre premier", definition: "Un entier supérieur à 1 qui n'a que deux diviseurs : 1 et lui-même.", example: "$7$ est premier." },
  image: {
    type: "image",
    url: "https://exemple.org/photo.jpg",
    caption: "Légende de la photo",
    _note: "Fournis directement une URL (pas de recherche automatique côté import à la main) : image libre de droits, lien direct.",
  },
  exercise: {
    type: "exercise",
    exercise_index: 1,
    _note: "Position dans le tableau \"exercises\" de LA LEÇON (1, 2, 3...), voir le modèle de cours.",
  },};

/** Catalogue des blocs d'un cours (hors figures, qui sont dans EDUFIG_GUIDE). */
export const FIGURE_CATALOG: Record<string, unknown> = { ...TEXT_BLOCKS, ...TABLE_BLOCKS };

/** Catalogue pour le champ "figure" d'une question : les tableaux (les figures sont dans EDUFIG_GUIDE). */
export const QUESTION_FIGURE_CATALOG: Record<string, unknown> = { ...TABLE_BLOCKS };
