/** Modèles JSON à remplir à la main pour créer un cours / exercice / quiz,
 * puis à importer via "Importer un fichier" en admin.
 *
 * `_format: "source"` dit à l'import de COMPILER ce fichier (texte brut avec
 * $...$, blocs déclaratifs) vers le format affiché par le site — sans ce
 * champ, l'import suppose que le contenu est déjà compilé (ex: un export
 * récupéré puis ré-importé tel quel) et ne le touche pas.
 * Voir `src/lib/ai/handAuthoredContent.ts` pour la compilation, et
 * `src/lib/figureCatalog.ts` pour le catalogue complet des blocs/figures
 * (EduFig, le format actuel des figures, en tête).
 *
 * Tout champ qui commence par `_` est ignoré à l'import : le fichier peut être
 * envoyé tel quel à quelqu'un qui le remplit, il garde ses explications.
 */
import { EDUFIG_GUIDE, FIGURE_CATALOG, FIGURE_CATALOG_COMMENT, QUESTION_FIGURE_CATALOG } from "@/lib/figureCatalog";

/** Règles d'écriture communes aux trois modèles. */
const WRITING_RULES = [
  "IMPORTANT : l'import crée TOUJOURS un nouveau contenu. Ne copie jamais le champ \"id\" d'un export : il est ignoré, et l'original n'est jamais modifié. Pour partir d'un contenu existant, exporte-le puis retire son \"id\".",
  "TEXTE BRUT uniquement, jamais de HTML. Les maths s'écrivent en LaTeX entre dollars : $\\frac{3}{4}$, $x^2$, $\\sqrt{25}$. ATTENTION : dans un fichier JSON chaque antislash est DOUBLÉ (\\\\frac dans le fichier pour afficher \\frac). Pas de caractères spéciaux ² × √ : écris $x^2$, $\\times$, $\\sqrt{}$.",
  "Nombres à la française : virgule décimale. Dans une formule : $5{,}3$ (accolades obligatoires). Dans le texte : 5,3 ; milliers séparés par une espace : 12 500.",
  "Chaque question a UNE réponse précise et vérifiable. Pas d'ensemble infini, pas de « réponds par une phrase » vague. Si plusieurs réponses sont possibles, impose un format (ex : « donne les deux solutions séparées par un point-virgule »).",
  "Toute explication est mathématiquement vraie : refais chaque calcul avant de l'écrire (attention aux inégalités entre nombres négatifs, aux arrondis, aux unités).",
  "FIGURES : uniquement le format EduFig, documenté dans \"_figures\" (chaque type, chaque réglage, avec un exemple commenté). Deux façons de faire : (a) copie l'exemple voulu de \"_figures\" et change ses nombres, la figure est dessinée à l'échelle ; (b) décris la figure avec des mots dans \"_figure_note\" (points, longueurs, angles, parallèles, ce qui est inconnu et marqué « ? »), elle sera transformée ensuite en vraie figure.",
  "Fond quadrillé : seulement quand il sert (lire des coordonnées, compter des carreaux, transformation sur quadrillage).",
  "Les nombres d'une figure sont EXACTEMENT ceux de l'énoncé : si l'énoncé dit AB = 5 cm, la figure a AB = 5. Une figure incohérente avec l'énoncé est signalée.",
];

const LEVELS =
  "cp | ce1 | ce2 | cm1 | cm2 | 6eme | 5eme | 4eme | 3eme | 2nde | 1ere-generale | 1ere-generale-maths | terminale-generale | terminale-generale-maths | terminale-generale-complementaires | terminale-generale-expertes";

export const COURSE_JSON_TEMPLATE = {
  _type: "course",
  _version: "3",
  _format: "source",
  _comment:
    "MODÈLE DE COURS, remplis title/description/subject/level puis content_json. " +
    "Chaque leçon a des \"blocks\" (le cours, dans l'ordre) et des \"exercises\" " +
    "(les mini-exercices intégrés : 2 à 3 par leçon, référencés depuis \"blocks\" " +
    "par {\"type\":\"exercise\",\"exercise_index\":N}, N = position dans \"exercises\"). " +
    "Voir \"_figures\" pour toutes les figures (EduFig) et \"_blocks_catalogue\" pour les blocs de texte et les tableaux.",
  _regles: [
    ...WRITING_RULES,
    "Un mini-exercice (\"exercises\") est une question à réponse courte : question, answer, hint (indice d'une phrase), explanation. Il n'a pas de figure à lui : mets la figure dans \"blocks\", juste AVANT l'emplacement {\"type\":\"exercise\"} correspondant.",
    "Le cours explique avant de demander : définition ou propriété (bloc callout), méthode pas à pas avec un exemple traité, puis le mini-exercice.",
  ],
  _commentaire_figures:
    "Liste ici (une ligne par figure) toutes les figures du cours avec la leçon concernée, par ex. : 'Leçon 2 : triangle ABC rectangle en B, AB = 5 cm, BC = 12 cm, AC à trouver'. Ignoré à l'import, sert de contrôle.",
  _valeurs_possibles: {
    level: LEVELS,
    difficulty_level: "easy | medium | hard",
    status: "draft (brouillon, à relire) | published",
    duration: "durée d'une leçon en minutes",
  },
  title: "Titre du cours",
  description: "Ce que l'élève saura faire à la fin (2-3 phrases).",
  subject: "Nombres et calculs",
  level: "6eme",
  difficulty_level: "medium",
  status: "draft",
  thumbnail_url: "",
  folder_id: null,
  estimated_time: 30,
  _figures: EDUFIG_GUIDE,
  _blocks_catalogue: { _comment: FIGURE_CATALOG_COMMENT, ...FIGURE_CATALOG },
  content_json: [
    {
      title: "Nom du chapitre",
      lessons: [
        {
          title: "Titre de la première leçon",
          duration: 15,
          blocks: [
            { type: "paragraph", content: "Paragraphe d'accroche : une situation concrète, un exemple du quotidien." },
            { type: "callout", variant: "note", title: "Définition", paragraphs: ["La définition ou la propriété clé de la leçon."] },
            { type: "display_math", latex: "a^2 + b^2 = c^2" },
            { type: "exercise", exercise_index: 1 },
            { type: "paragraph", content: "La méthode, expliquée pas à pas, avec un exemple traité : $3 \\times 4 = 12$." },
            { type: "exercise", exercise_index: 2 },
          ],
          exercises: [
            {
              question: "Énoncé du 1er mini-exercice, en lien direct avec ce qui précède.",
              answer: "Réponse attendue, concise.",
              hint: "Un indice d'une phrase.",
              explanation: "Correction complète, expliquée.",
            },
            {
              question: "Énoncé du 2e mini-exercice.",
              answer: "Réponse attendue.",
              hint: "Un indice.",
              explanation: "Correction complète.",
            },
          ],
        },
        {
          title: "Titre de la deuxième leçon (avec des figures)",
          duration: 15,
          blocks: [
            { type: "paragraph", content: "Cette leçon illustre l'usage des figures : le triangle ABC est rectangle en B, avec $AB = 5$ cm et $BC = 12$ cm." },
            {
              type: "edufig",
              fig: {
                kind: "geometry",
                unit: "cm",
                caption: "Triangle ABC rectangle en B",
                steps: [{ op: "triangle", names: ["A", "B", "C"], right: "B", lengths: { AB: 5, BC: 12 } }],
                items: [
                  { type: "segment", from: "A", to: "B", label: true },
                  { type: "segment", from: "B", to: "C", label: true },
                  { type: "segment", from: "A", to: "C", label: "?" },
                ],
              },
              _figure_note: "(Facultatif si la figure est remplie.) Triangle ABC rectangle en B, AB = 5 cm, BC = 12 cm, AC inconnu marqué ?",
            },
            { type: "exercise", exercise_index: 1 },
          ],
          exercises: [
            {
              question: "Calcule la longueur $AC$ du triangle ci-dessus.",
              answer: "$AC = 13$ cm.",
              hint: "Quel théorème relie les trois côtés d'un triangle rectangle ?",
              explanation: "$AC^2 = AB^2 + BC^2 = 25 + 144 = 169$, donc $AC = \\sqrt{169} = 13$ cm.",
            },
          ],
        },
      ],
    },
  ],
};

export const EXERCISE_JSON_TEMPLATE = {
  _type: "exercise",
  _version: "3",
  _format: "source",
  _comment:
    "MODÈLE D'EXERCICE : une ou plusieurs \"pages\", chaque page a des \"blocks\", chaque bloc = UNE question. " +
    "Garde les blocs dont tu as besoin, supprime les autres. " +
    "type possible : text_input | single_choice | true_false | qcm | fill_in_the_blank | matching | ordering | categorize | number_line_point | click_error | coding | impossible_search. " +
    "\"figure\" (optionnel, sur n'importe quel bloc) : une figure EduFig copiée de \"_figures\", ou un tableau de \"_tableaux_catalogue\".",
  _regles: [
    ...WRITING_RULES,
    "L'ÉNONCÉ (\"content\") ne contient NI la réponse NI la démarche NI un calcul mené jusqu'au résultat. Tout ça va dans \"explanation\" (la correction, complète, pas à pas).",
    "Titre précis qui dit ce que l'élève va faire (jamais le simple nom du chapitre). Progression du plus simple au plus exigeant, au niveau de la classe (pas de question d'un niveau inférieur).",
    "Chaque question commence par une consigne précise (Calcule…, Justifie…, Détermine…, Complète…, Construis…).",
    "Réponses : text_input = la valeur attendue dans \"correctAnswer\" ; single_choice / true_false = recopie EXACTEMENT une des \"options\" ; qcm = tableau de bonnes réponses (recopiées des options) ; ordering = \"items\" écrits dans le BON ordre (le site les mélange) ; click_error = index (0, 1, 2…) de l'étape fausse ; number_line_point = nombre.",
  ],
  _commentaire_figures:
    "Liste ici (une ligne par figure) toutes les figures de l'exercice avec le numéro de la question concernée, par ex. : 'Q1 : triangle ABC rectangle en B, AB = 5 cm, BC = 12 cm, AC à trouver' ; 'Q2 : repère avec la droite y = 2x - 1 et le point A(2 ; 3)'. Ignoré à l'import, sert de contrôle.",
  _valeurs_possibles: {
    level: LEVELS,
    difficulty_level: "easy | medium | hard",
    status: "draft (brouillon, à relire) | published",
    time_limit_minutes: "durée conseillée en minutes (0 = pas de limite)",
    points: "points de la question (2 par défaut)",
  },
  title: "Calculer une longueur avec le théorème de Pythagore",
  description: "Description courte de l'exercice (1 phrase).",
  type: "standard",
  level: "3eme",
  difficulty_level: "medium",
  grading_type: "auto",
  status: "draft",
  thumbnail_url: "",
  time_limit: 0,
  time_limit_minutes: 20,
  min_score_percent: 0,
  max_attempts: 3,
  _figures: EDUFIG_GUIDE,
  _tableaux_catalogue: { _comment: "Tableaux, à mettre dans le champ \"figure\" d'une question. Ignoré à l'import.", ...QUESTION_FIGURE_CATALOG },
  content_json: [
    {
      id: "page-1",
      title: "Questions",
      blocks: [
        {
          id: "block-1",
          type: "text_input",
          title: "Question 1",
          content: "Le triangle $ABC$ est rectangle en $B$ avec $AB = 5$ cm et $BC = 12$ cm. Calcule la longueur $AC$, en cm.",
          figure: {
            type: "edufig",
            fig: {
              kind: "geometry",
              unit: "cm",
              steps: [{ op: "triangle", names: ["A", "B", "C"], right: "B", lengths: { AB: 5, BC: 12 } }],
              items: [
                { type: "segment", from: "A", to: "B", label: true },
                { type: "segment", from: "B", to: "C", label: true },
                { type: "segment", from: "A", to: "C", label: "?" },
              ],
            },
          },
          _figure_note: "(Facultatif si \"figure\" est remplie.) Triangle ABC rectangle en B, AB = 5 cm, BC = 12 cm, AC inconnu marqué ?",
          correctAnswer: "13",
          explanation:
            "Le triangle $ABC$ est rectangle en $B$, donc d'après le théorème de Pythagore : $AC^2 = AB^2 + BC^2 = 5^2 + 12^2 = 25 + 144 = 169$. Donc $AC = \\sqrt{169} = 13$ cm.",
          points: 2,
        },
        {
          id: "block-2",
          type: "single_choice",
          title: "Question 2",
          content: "Quelle est la fonction dont la droite est représentée ci-dessous ?",
          figure: {
            type: "edufig",
            fig: {
              kind: "graph",
              x: [-3, 4],
              curves: [{ expr: "2x - 1", name: "f" }],
              points: [{ x: 2, y: 3, name: "A", guides: true }],
            },
          },
          options: ["$f(x) = 2x - 1$", "$f(x) = x + 1$", "$f(x) = -2x + 7$", "$f(x) = 3x - 3$"],
          correctAnswer: "$f(x) = 2x - 1$",
          explanation:
            "La droite passe par $(0\\,;\\,-1)$ et par $A(2\\,;\\,3)$ : le coefficient directeur est $\\frac{3-(-1)}{2-0} = 2$ et l'ordonnée à l'origine est $-1$.",
          points: 2,
        },
        {
          id: "block-3",
          type: "true_false",
          title: "Question 3",
          content: "Un triangle de côtés $6$ cm, $8$ cm et $10$ cm est rectangle.",
          options: ["Vrai", "Faux"],
          correctAnswer: "Vrai",
          explanation: "$6^2 + 8^2 = 36 + 64 = 100 = 10^2$ : d'après la réciproque du théorème de Pythagore, le triangle est rectangle.",
          points: 1,
        },
        {
          id: "block-4",
          type: "qcm",
          title: "Question 4 (plusieurs bonnes réponses)",
          content: "Quelles valeurs sont solutions de l'équation $x^2 = 9$ ?",
          options: ["$3$", "$-3$", "$9$", "$0$"],
          correctAnswer: ["$3$", "$-3$"],
          explanation: "$3^2 = 9$ et $(-3)^2 = 9$ ; $9^2 = 81$ et $0^2 = 0$.",
          points: 2,
        },
        {
          id: "block-5",
          type: "fill_in_the_blank",
          title: "Question 5",
          content: "Dans un triangle rectangle, le carré de l'hypoténuse est égal à [...] des carrés des deux autres côtés.",
          blanks: ["la somme"],
          explanation: "C'est l'énoncé du théorème de Pythagore : $a^2 + b^2 = c^2$.",
          points: 1,
        },
        {
          id: "block-6",
          type: "matching",
          title: "Question 6",
          content: "Associe chaque triangle rectangle à la longueur de son hypoténuse.",
          pairs: [
            { left: "Côtés de l'angle droit : 3 et 4", right: "5" },
            { left: "Côtés de l'angle droit : 5 et 12", right: "13" },
            { left: "Côtés de l'angle droit : 6 et 8", right: "10" },
          ],
          explanation: "$3^2+4^2=25$ ; $5^2+12^2=169$ ; $6^2+8^2=100$.",
          points: 3,
        },
        {
          id: "block-7",
          type: "ordering",
          title: "Question 7",
          content: "Remets dans l'ordre les étapes de la rédaction.",
          items: [
            "Le triangle ABC est rectangle en B.",
            "D'après le théorème de Pythagore, AC² = AB² + BC².",
            "AC² = 5² + 12² = 169.",
            "AC = 13 cm.",
          ],
          explanation: "On annonce l'hypothèse, on cite le théorème, on calcule, on conclut.",
          points: 2,
        },
        {
          id: "block-8",
          type: "categorize",
          title: "Question 8",
          content: "Range chaque triplet de longueurs dans la bonne catégorie.",
          categories: ["Triangle rectangle", "Pas rectangle"],
          categoryItems: [
            { text: "3 ; 4 ; 5", category: "Triangle rectangle" },
            { text: "5 ; 12 ; 13", category: "Triangle rectangle" },
            { text: "4 ; 5 ; 6", category: "Pas rectangle" },
          ],
          explanation: "On compare le carré du plus grand côté à la somme des carrés des deux autres.",
          points: 3,
        },
        {
          id: "block-9",
          type: "number_line_point",
          title: "Question 9",
          content: "Place sur la droite graduée le point d'abscisse $\\sqrt{2}$ (valeur approchée à $0{,}1$ près).",
          numberLineMin: 0,
          numberLineMax: 3,
          numberLineStep: 0.1,
          correctAnswer: "1.4",
          explanation: "$\\sqrt{2} \\approx 1{,}414$.",
          points: 2,
        },
        {
          id: "block-10",
          type: "click_error",
          title: "Question 10",
          content: "Clique sur l'étape où se trouve l'erreur.",
          steps: ["AC² = AB² + BC²", "AC² = 5² + 12²", "AC² = 10 + 24", "AC = √34"],
          correctAnswer: "2",
          explanation: "$5^2 = 25$ et $12^2 = 144$ (et non $10$ et $24$) : l'erreur est à la 3e ligne, donc l'index 2 (on compte à partir de 0).",
          points: 2,
        },
      ],
    },
  ],
};

export const QUIZ_JSON_TEMPLATE = {
  _type: "quiz",
  _version: "3",
  _format: "source",
  _comment:
    "MODÈLE DE QUIZ : un tableau de questions. type possible : single_choice (défaut, exactement 4 options) | multiple_choice | true_false | text_input | impossible_search. " +
    "\"figure\" (optionnel, sur n'importe quelle question) : une figure EduFig copiée de \"_figures\", ou un tableau de \"_tableaux_catalogue\".",
  _regles: [
    ...WRITING_RULES,
    "single_choice : exactement 4 propositions DISTINCTES, une seule bonne ; \"correctAnswer\" recopie EXACTEMENT une des options. Les 3 mauvaises sont plausibles (erreurs classiques), pas absurdes.",
    "multiple_choice : \"correctAnswer\" est un TABLEAU de bonnes réponses recopiées des options. true_false : \"correctAnswer\" vaut \"Vrai\" ou \"Faux\". text_input / impossible_search : \"correctAnswer\" est la réponse (ou la justification) attendue, sans options.",
    "Plusieurs questions sur un même document ou une même figure : donne-leur le même \"group_id\" et un \"group_intro\" (le texte commun, affiché une fois).",
    "La question (\"text\") ne contient pas la réponse ; l'\"explanation\" explique pourquoi la bonne réponse est juste (et, si utile, pourquoi une erreur classique est fausse).",
  ],
  _commentaire_figures:
    "Liste ici (une ligne par figure) toutes les figures du quiz avec le numéro de la question concernée, par ex. : 'Q3 : droite graduée de -5 à 5 avec les points A(-3), B(0), C(2)'. Ignoré à l'import, sert de contrôle.",
  _valeurs_possibles: {
    level: LEVELS,
    difficulty_level: "easy | medium | hard",
    status: "draft (brouillon, à relire) | published",
    time_limit_minutes: "durée conseillée en minutes (0 = pas de limite)",
    estimated_time: "durée estimée affichée aux élèves, en minutes",
    points: "points de la question (1 par défaut)",
  },
  title: "Titre du quiz",
  description: "Description courte",
  type: "standard",
  level: "6eme",
  difficulty_level: "medium",
  grading_type: "auto",
  status: "draft",
  estimated_time: 10,
  time_limit_minutes: 10,
  min_score_percent: 0,
  max_attempts: 3,
  _figures: EDUFIG_GUIDE,
  _tableaux_catalogue: { _comment: "Tableaux, à mettre dans le champ \"figure\" d'une question. Ignoré à l'import.", ...QUESTION_FIGURE_CATALOG },
  content_json: [
    {
      id: "q-1",
      type: "single_choice",
      text: "Combien font $6 \\times 7$ ?",
      options: ["36", "42", "48", "40"],
      correctAnswer: "42",
      explanation: "$6 \\times 7 = 42$.",
      points: 1,
    },
    {
      id: "q-2",
      type: "single_choice",
      text: "Quelle affirmation est vraie ?",
      options: ["$\\sqrt{2} \\in \\mathbb{Q}$", "$\\sqrt{2} \\notin \\mathbb{Q}$", "$\\sqrt{2} \\in \\mathbb{Z}$", "$\\sqrt{2} \\in \\mathbb{N}$"],
      correctAnswer: "$\\sqrt{2} \\notin \\mathbb{Q}$",
      explanation: "$\\sqrt{2}$ est irrationnel : il n'appartient pas à $\\mathbb{Q}$.",
      points: 1,
    },
    {
      id: "q-3",
      type: "single_choice",
      text: "Sur la droite graduée, quel point correspond à $-3$ ?",
      figure: {
        type: "edufig",
        fig: {
          kind: "numberline",
          min: -5,
          max: 5,
          step: 1,
          points: [
            { value: -3, name: "A" },
            { value: 0, name: "B" },
            { value: 2, name: "C" },
          ],
        },
      },
      _figure_note: "(Facultatif si \"figure\" est remplie.) Droite graduée de -5 à 5, pas 1, avec les points A(-3), B(0), C(2).",
      options: ["A", "B", "C", "Aucun"],
      correctAnswer: "A",
      explanation: "Le point A est placé sur la graduation $-3$.",
      points: 1,
    },
    {
      id: "q-4",
      type: "single_choice",
      text: "Le triangle $ABC$ est rectangle en $B$. Quelle est la longueur de $AC$, en cm ?",
      figure: {
        type: "edufig",
        fig: {
          kind: "geometry",
          unit: "cm",
          steps: [{ op: "triangle", names: ["A", "B", "C"], right: "B", lengths: { AB: 3, BC: 4 } }],
          items: [
            { type: "segment", from: "A", to: "B", label: true },
            { type: "segment", from: "B", to: "C", label: true },
            { type: "segment", from: "A", to: "C", label: "?" },
          ],
        },
      },
      options: ["5", "7", "12", "25"],
      correctAnswer: "5",
      explanation: "$AC^2 = 3^2 + 4^2 = 25$, donc $AC = 5$ cm.",
      points: 1,
    },
    {
      id: "q-5",
      type: "multiple_choice",
      text: "Quels nombres sont premiers ? (plusieurs réponses)",
      options: ["$2$", "$9$", "$11$", "$15$"],
      correctAnswer: ["$2$", "$11$"],
      explanation: "$2$ et $11$ n'ont que deux diviseurs. $9 = 3 \\times 3$ et $15 = 3 \\times 5$.",
      points: 2,
    },
    {
      id: "q-6",
      type: "true_false",
      text: "$0{,}5$ est égal à $\\frac{1}{2}$.",
      correctAnswer: "Vrai",
      explanation: "$\\frac{1}{2} = 1 \\div 2 = 0{,}5$.",
      points: 1,
    },
    {
      id: "q-7",
      type: "text_input",
      text: "Calcule $\\frac{3}{4} + \\frac{1}{4}$.",
      correctAnswer: "1",
      explanation: "$\\frac{3}{4} + \\frac{1}{4} = \\frac{4}{4} = 1$.",
      points: 1,
    },
  ],
};

/** Télécharge un modèle JSON à remplir à la main */
export function downloadJSONTemplate(template: object, filename: string) {
  const blob = new Blob([JSON.stringify(template, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
