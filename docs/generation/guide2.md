# Écrire un chapitre de 2nde pour Educalcul
Dossier de travail (cd dedans) : /tmp/claude-0/s/182609298333/scratchpad/gen
Tu écris UN script Python par chapitre, `ch2_<id>.py` (`from l2 import *`, il finit par `ECRIRE("<id>", …)`). Il produit 1 cours, 5 exercices, 2 quiz de 10 questions.
À lire une seule fois : ce guide, `l2.py` (tous les raccourcis), `prog/<id>.json` (programme, titres et ordre des leçons, précisions), `fig2-<lettre du chapitre>.txt` (figures : `FIG("légende", kind=…, …)` reprend le contenu de "fig" en changeant les nombres). Rien d'autre.

## Méthode
Écris tout le fichier en une fois (Write), puis `python3 ch2_<id>.py && node outil.mjs check <id>`. Corrige par petits Edit groupés jusqu'à « <id> OK ». Avant d'écrire, calcule les réponses non évidentes (Python). Le contrôle recalcule seulement les égalités numériques : une réponse fausse, un énoncé ambigu ou une figure fausse restent à ta charge. Ne modifie ni `outil.*`, ni `l2.py`, ni `prog/`. Aucun sous-agent.

## Le cours : un bon prof de lycée, clair et complet, pour un élève moyen de 15 ans
- Une leçon par titre de `lecons`, dans cet ordre : « 1. … », « 2. … », la dernière « N. Récapitulatif ».
- Chaque leçon (1 500 à 4 000 caractères) : accroche concrète (1 ou 2 phrases) ; encadré NOTE (définition ou propriété exacte, avec le POURQUOI ou une courte démonstration quand elle est simple) ; figure, tableau ou programme utile ; EXEMPLE résolu en 3 à 6 étapes ; 2 à 4 mini-exercices placés (EX(i)) juste après ce qu'ils travaillent ; WARN avec l'erreur classique et un contre-exemple.
- 4 figures (ou VARIATIONS, PYTHON) au moins par cours, toutes avec légende.
- Mini-exercice : la réponse est un nombre, une fraction `$\frac{3}{4}$`, ou oui/non (« Réponds par oui ou non. »). Pas de « trace » ni « démontre ».
- Récapitulatif : un H par notion + la règle + un exemple, puis CHECK de 4 à 6 « Je sais … ». Pas d'exercice.

## Les 5 exercices : 1 easy, 3 medium, 1 hard
- TXT (vraie situation, prénoms et contextes variés, ou problème de maths net) puis 4 à 6 questions qui progressent et font vraiment réfléchir : choisir la méthode, enchaîner deux calculs, repérer une erreur, interpréter. Pas de question évidente, pas de question dont la réponse est dans l'énoncé, une autre question ou la figure. 5 types différents sur l'ensemble, 3 figures au moins (1 en Python). Le « hard » enchaîne deux raisonnements.
- NB : un nombre seul (`-4`, `3,5`, `$\frac{3}{4}$`) ; unité et arrondi demandés dans la question. Si la réponse est une expression, un intervalle, une équation ou des coordonnées : QCM.
- TROUS : `[...]` hors des formules, un mot ou un nombre, variantes avec `|`.

## Les 2 quiz
« Quiz 2nde : <titre> » (l'essentiel) et « Quiz 2nde : <titre> (révisions) » (un peu plus exigeant). 20 questions toutes différentes, dont 2 ou 3 QVF par quiz (des vrais et des faux) ; les choix faux de QQ sont des erreurs classiques d'élève ; 2 figures ou tableaux par quiz (sauf Python).

## Écriture
- Français correct avec accents, tutoiement, phrases courtes, « on » pour les méthodes. Pas de tiret long, pas de Markdown, pas de HTML, pas de phrase creuse.
- Formules entre `$` seuls, en `r"..."`. Virgule : 3,5 dans le texte, `$3{,}5$` en formule. Milliers : 12 500 (`$12\,500$`). Unités hors formule. Fractions, ×, ÷, racines : toujours en formule.
- Notations : ensembles `$\mathbb{R}$` ; intervalle `$[-2 \,; 5[$`, infini `$]-\infty \,; 3]$` ; vecteur `$\overrightarrow{AB}$`, `$\vec{u}$` ; coordonnées d'un point `$A(3 \,; -2)$`, d'un vecteur `$\vec{u}\begin{pmatrix}3\\-2\end{pmatrix}$` ; union `$A \cup B$`, contraire `$\overline{A}$` ; `$P_A(B)$`. Dans une phrase, « environ » ou `$\approx$` pour un arrondi, jamais `=`.
- Tableau de signes : TABLE(["$x$", "$-\infty$", "", "$2$", "", "$+\infty$"], ["$x - 2$", "", "$-$", "$0$", "$+$", ""]) ; valeur interdite : « || ».
- VARIATIONS : points, valeurs (« || » n'existe pas : fais deux tableaux pour la fonction inverse), sens "up"/"down".
- Code Python : PYTHON("""…""", "légende") dans le cours (exécutable, teste-le) ; dans un énoncé, bloc ``` sur ses propres lignes ou `x = 3` en ligne. Indentation de 4 espaces.
- Rester au niveau 2nde : pas de dérivée, pas de second degré par discriminant, pas de produit scalaire, pas de suites, pas de logarithme.

Rapport final : une ligne par chapitre (« <id> OK » ou ce qui bloque). Rien d'autre.
