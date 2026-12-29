# Écrire un chapitre de 1ère spé maths pour Educalcul
Dossier de travail (cd dedans) : /tmp/claude-0/s/182609298333/scratchpad/gen
Tu écris UN script Python par chapitre, `ch1_<id>.py` (`from l2 import *`, il finit par `ECRIRE("<id>", …)`). Il produit 1 cours, 5 exercices, 2 quiz de 10 questions.
À lire une seule fois : ce guide, `l2.py` (tous les raccourcis), `prog/<id>.json` (programme, titres et ordre des leçons, précisions), `fig1-<lettre du chapitre>.txt` (lettre = 2e caractère de l'id) (figures : `FIG("légende", kind=…, …)` reprend le contenu de "fig" en changeant les nombres). Rien d'autre.

## Méthode
Écris tout le fichier en une fois (Write), puis `python3 ch1_<id>.py && node outil.mjs check <id>`. Corrige par petits Edit groupés jusqu'à « <id> OK ». Avant d'écrire, calcule les réponses non évidentes (Python). Le contrôle recalcule seulement les égalités numériques : une réponse fausse, un énoncé ambigu ou une figure fausse restent à ta charge. Ne modifie ni `outil.*`, ni `l2.py`, ni `prog/`. Aucun sous-agent.

## Le cours : un bon prof de lycée, clair et complet, pour un élève de 16 ans qui a choisi la spécialité
- `difficulte` (argument de ECRIRE) : "easy", "medium" ou "hard". `description` : une phrase qui ne répète pas le titre.
- Chaque contenu, capacité et démonstration de `prog/<id>.json` est traité (la démonstration est écrite en entier dans le cours). Rien au-delà du programme.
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
« Quiz 1ère spé : <titre> » (l'essentiel) et « Quiz 1ère spé : <titre> (révisions) » (un peu plus exigeant). 10 questions par quiz, toutes différentes, dont 2 ou 3 QVF par quiz (des vrais et des faux) ; les choix faux de QQ sont des erreurs classiques d'élève ; 2 figures ou tableaux par quiz (sauf Python).

## Écriture
- Français correct avec accents, tutoiement, phrases courtes, « on » pour les méthodes. Pas de tiret long, pas de Markdown, pas de HTML, pas de phrase creuse.
- Formules entre `$` seuls, en `r"..."`. Virgule : 3,5 dans le texte, `$3{,}5$` en formule. Milliers : 12 500 (`$12\,500$`). Unités hors formule. Fractions, ×, ÷, racines : toujours en formule.
- Notations : ensembles `$\mathbb{R}$` ; intervalle `$[-2 \,; 5[$`, infini `$]-\infty \,; 3]$` ; vecteur `$\overrightarrow{AB}$`, `$\vec{u}$` ; coordonnées d'un point `$A(3 \,; -2)$`, d'un vecteur `$\vec{u}\begin{pmatrix}3\\-2\end{pmatrix}$` ; union `$A \cup B$`, contraire `$\overline{A}$` ; `$P_A(B)$` ; suite `$(u_n)$`, `$u_{n+1}$` ; dérivée `$f'(x)$` ; `$\mathrm{e}^{x}$` ; produit scalaire `$\vec{u} \cdot \vec{v}$`, norme `$\|\vec{u}\|$` ; `$E(X)$`, `$V(X)$`, `$[X = 2]$`. Dans une phrase, « environ » ou `$\approx$` pour un arrondi, jamais `=`.
- Tableau de signes : TABLE(["$x$", "$-\infty$", "", "$2$", "", "$+\infty$"], ["$x - 2$", "", "$-$", "$0$", "$+$", ""]) ; valeur interdite : « || ».
- VARIATIONS : points, valeurs (« || » n'existe pas : fais deux tableaux pour la fonction inverse), sens "up"/"down".
- Code Python : PYTHON("""…""", "légende") dans le cours (exécutable, teste-le) ; dans un énoncé, bloc ``` sur ses propres lignes ou `x = 3` en ligne. Indentation de 4 espaces.
- Rester au programme de 1ère spé : pas de logarithme, pas de limite calculée par théorème, pas de dérivée d'une composée (sauf $\mathrm{e}^{kt}$ et $\mathrm{e}^{ax+b}$), pas de primitive, pas de loi binomiale ni de coefficient binomial, pas de fonctions cos et sin dérivées.
- Chaque notion du cours voisin reste dans son cours (voir `precisions`).

## Fautes que les relecteurs ont corrigées partout : NE LES FAIS PAS
1. La figure, sa légende ou le cours donne la réponse d'une question (la légende décrit, elle ne conclut pas ; pas de point ou de valeur à trouver écrit sur la figure).
2. Question recopiée de l'exemple du cours, ou répétée (mêmes nombres, ou même question tournée autrement) entre mini-exercices, exercices et quiz.
3. Explication sans calcul complet : chaque explication refait tout le calcul EN FORMULE et donne le résultat.
4. Programme Python hors sujet ou décoratif. Il doit calculer une notion de la leçon et afficher quelque chose.
5. Contre-exemple absurde ou qui ne montre pas l'erreur annoncée.
6. Propriété ou méthode utilisée dans un exercice mais absente du cours.
7. Formule dans un titre de leçon.
8. Nombre écrit « 0{,}46 » hors formule (dans le texte : 0,46).
9. Question triviale (réponse lue sans réfléchir).
10. Repère non dit orthonormé quand on calcule distance, norme, produit scalaire, cercle ou vecteur normal.
11. Condition oubliée (a non nul, discriminant positif, q non nul, P(A) non nul, f dérivable) ; QCM à deux bonnes réponses ; tableau de signes incomplet.

Code cité dans une phrase : entre accents graves ; une boucle citée dans une question : bloc ``` sur plusieurs lignes.

## Avant de rendre
Une fois `check` OK : `python3 texte2.py <id>` (0 erreurs), lis UNE fois `lu2/<id>.txt` avec la liste ci-dessus, corrige, puis `python3 ch1_<id>.py && node outil.mjs check <id> && python3 expl.py <id> && python3 nu.py <id>` et corrige ce qui est signalé (expl.py a de fausses alertes).
Rapport final : une ligne par chapitre (« <id> OK » ou ce qui bloque). Rien d'autre.
- « positif » et « négatif » incluent zéro : écrire « strictement » dès que les bornes comptent.
