# Écrire un chapitre de Terminale spé maths pour Educalcul
Dossier (cd dedans) : /tmp/claude-0/s/182609298333/scratchpad/gen
Tu écris UN script Python par chapitre, `chT_<id>.py` (`from l2 import *`, il finit par `ECRIRE("<id>", description, difficulte, lecons, exercices, quiz)`). Il produit 1 cours, 5 exercices, 2 quiz de 10 questions.
Lis une seule fois : ce guide, `l2.py` (tous les raccourcis), `ch1_1b2.py` (exemple complet de 1ère : copie sa forme, pas son contenu ni son niveau), `figT.txt` (figures), puis pour chaque chapitre `prog/<id>.json`. Rien d'autre.

## Méthode
Écris tout le fichier en une fois (Write), puis `python3 chT_<id>.py && node outil.mjs check <id>`. Corrige par petits Edit groupés jusqu'à « <id> OK ».
Calcule CHAQUE réponse avec Python (sympy) avant de l'écrire. Le contrôle ne recalcule que les égalités numériques : une réponse fausse, un énoncé ambigu ou une figure fausse restent à ta charge.
Ne modifie ni `outil.*`, ni `l2.py`, ni `prog/`. Aucun sous-agent, aucune base, rien dans /home/user/Educalcul.

## Le cours (bon professeur, élève de Terminale qui prépare le bac)
- `description` : une phrase qui ne répète pas le titre. `difficulte` : "medium" si la « Difficulté » de prog est « Moyenne », sinon "hard".
- Les leçons de `lecons`, mêmes titres, même ordre, numéro compris, ni plus ni moins. Pas de formule dans un titre.
- Tous les « Contenus », « Capacités attendues » et « Démonstrations » sont traités ; chaque démonstration est écrite en entier. `precisions` dit ce qui reste dans les autres chapitres.
- Chaque leçon (hors récapitulatif) : accroche concrète (1 ou 2 phrases) ; NOTE (définition ou théorème exact, hypothèses comprises) ; figure, tableau ou programme utile ; **3 EXEMPLE résolus gradués** (application, puis méthode en 2 étapes, puis niveau bac rédigé comme sur une copie : hypothèses vérifiées, théorème cité, conclusion) en 3 à 6 étapes ; 2 à 4 mini-exercices placés (EX(i)) juste après ce qu'ils travaillent ; WARN avec l'erreur classique et un contre-exemple.
- Par cours : 4 éléments au moins parmi FIG, VARIATIONS, PYTHON, toujours légendés.
- Mini-exercice : un vrai calcul ; réponse = nombre, fraction `$\frac{3}{4}$`, `$\sqrt{2}$`, ou oui/non (« Réponds par oui ou non. »).
- Récapitulatif : au moins 3 H, chacun suivi de la règle et d'un exemple, puis CHECK de 4 à 6 « Je sais … ». Aucun exercice.

## 5 exercices (dans cet ordre : easy, medium, medium, medium, hard), 4 à 12 questions
1. easy : 5 questions, application directe des exemples du cours, une étape chacune, jamais lisible sans calcul.
2 et 3. medium : 6 questions, type contrôle : 2 faciles d'abord, puis 2 à 3 étapes.
4. medium : 6 ou 7 questions, un problème concret.
5. hard : 7 ou 8 questions au plus, un seul problème type bac ; seules les 2 dernières sont difficiles ; les résultats intermédiaires sont donnés (« on admet que… ») pour qu'un élève bloqué continue.
- Jamais : une notion absente des leçons, une méthode non montrée dans un exemple, deux paramètres à la fois, des calculs lourds à la main. L'élève choisit la méthode.
- Au moins 5 types de questions sur l'ensemble (NB, QCM, VF, TROUS, ORDRE, ERREUR, RELIER, TRIER, MULTI) ; 3 figures au moins ; QCM : 4 choix, distracteurs = vraies erreurs d'élèves.
- NB : un nombre seul (`-4`, `3,5`, `$\frac{3}{4}$`), unité et arrondi demandés dans la question. Réponse avec ln, e, π, expression, intervalle, équation, coordonnées : QCM ou TROUS (on demande les coefficients).
- TROUS : `[...]` hors des formules, un mot ou un nombre, variantes avec `|`.

## 2 quiz
« Quiz Terminale spé : <titre du cours> » et « Quiz Terminale spé : <titre du cours> (révisions) » (un peu plus exigeant). 10 questions chacun (QQ, QVF), 2 ou 3 QVF avec des vrais et des faux, au plus 2 questions de définition, au moins 6 à 2 étapes, au moins 1 figure par quiz (2 si possible ; libre en t17).
Aucun doublon entre quiz, cours, mini-exercices et exercices (changer les nombres ET la question).

## Écriture
- Français correct avec accents, tutoiement, phrases courtes, « on » pour les méthodes. Pas de tiret long, pas de Markdown, pas de HTML.
- Formules entre `$` seuls, en `r"..."`. Virgule : 3,5 dans le texte, `$3{,}5$` en formule. Milliers : `$12\,500$`. Fractions, ×, ÷, racines toujours en formule. « environ » ou `$\approx$` pour un arrondi, jamais `=`.
- Notations : `$\mathbb{R}$`, `$\mathbb{N}$` ; intervalle `$[-2 \,; 5[$`, `$]0 \,; +\infty[$` ; `$\forall x \in \mathbb{R}$`, `$\exists$`, `$\Rightarrow$`, `$\Leftrightarrow$` ; `$A \cup B$`, `$A \cap B$`, `$\overline{A}$`, `$A \times B$`, `$\sum_{k=1}^{n} k$`, `$v \circ u$` ; `$n!$`, `$\binom{n}{k}$` ; `$(u_n)$`, `$\lim_{n \to +\infty} u_n$` ; `$\ln x$`, `$\mathrm{e}^{x}$` ; `$f'(x)$`, `$f''(x)$` ; `$\int_{a}^{b} f(x)\,\mathrm{d}x$` ; `$\vec{u} \cdot \vec{v}$`, `$\|\vec{u}\|$`, `$\overrightarrow{AB}$`, point `$A(1 \,; -2 \,; 3)$`, vecteur `$\vec{u}\begin{pmatrix}1\\-2\\3\end{pmatrix}$` ; `$P_A(B)$`, `$P(X = k)$`, `$\mathcal{B}(n \,; p)$`, `$E(X)$`, `$V(X)$`, `$\sigma(X)$`.
- Tableau de signes : TABLE(["$x$", "$-\infty$", "", "$2$", "", "$+\infty$"], ["$x - 2$", "", "$-$", "$0$", "$+$", ""]), valeur interdite « || ». VARIATIONS : points, valeurs, sens "up"/"down" (pas de « || »).
- Python : PYTHON("""…""", "légende") dans le cours (exécutable, sans saisie, teste-le) ; dans un énoncé, bloc ``` sur ses propres lignes. Pas de trou dans un bloc de code : repères (A), (B). Code cité dans une phrase entre accents graves.

## Ce qui est permis
Programme de Terminale spé et tout ce qui précède (Première). Une notion d'un autre chapitre de Terminale n'est utilisée que s'il vient AVANT (id plus petit), et jamais enseignée deux fois.
Ordre : t01 dénombrement, t02 vecteurs de l'espace, t03 orthogonalité, t04 représentations et équations, t05 logique et récurrence, t06 suites, t07 limites de fonctions, t08 dérivation et convexité, t09 continuité, t10 logarithme, t11 trigonométrie, t12 primitives et équations différentielles, t13 intégrales, t14 loi binomiale, t15 sommes de variables, t16 loi des grands nombres, t17 Python.
Interdit : nombres complexes, matrices, arithmétique, loi normale, densités, produit vectoriel, équation de sphère hors produit scalaire, développements limités, asymptotes obliques.

## Fautes à ne pas faire
1. Figure, légende, énoncé ou question suivante qui donne la réponse.
2. Question recopiée de l'exemple du cours ou répétée.
3. Explication sans calcul complet : refais tout le calcul en formule et donne le résultat.
4. Programme Python décoratif : il calcule une notion de la leçon et affiche quelque chose.
5. Propriété utilisée dans un exercice mais absente du cours.
6. Condition oubliée (TVI : continuité et stricte monotonie ; limite par encadrement ; q ≠ 1 ; ln d'un nombre strictement positif ; repère orthonormé dit ; indépendance) ; QCM à deux bonnes réponses.
7. « positif » inclut zéro : écrire « strictement » quand les bornes comptent.

## Avant de rendre
`check` OK, puis `python3 texte2.py <id>` (0 erreur), relis UNE fois `lu2/<id>.txt` en refaisant les calculs, corrige, puis `python3 chT_<id>.py && node outil.mjs check <id> && python3 expl.py <id> && python3 nu.py <id>` (expl.py a de fausses alertes).
Rapport : une ligne par chapitre (« <id> OK » ou ce qui bloque).
