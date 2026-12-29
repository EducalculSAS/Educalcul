# Écrire un chapitre de Terminale maths expertes pour Educalcul
Dossier (cd dedans) : /tmp/claude-0/s/182609298333/scratchpad/gen
Tu écris UN script Python par chapitre, `chX_<id>.py` (`from lx import *`, il finit par `ECRIRE("<id>", description, difficulte, lecons, exercices, quiz)`). Il produit 1 cours, 5 exercices, 2 quiz de 10 questions.
Lis une seule fois : ce guide, `l2.py` (raccourcis), `lx.py` (plan complexe, graphes, matrices), `chT_t10.py` (exemple de forme), `figT.txt` (autres figures), puis `prog/<id>.json`. Rien d'autre.

## Méthode
Écris tout le fichier en une fois, puis `python3 chX_<id>.py && node outil.mjs check <id>`. Corrige par petits Edit groupés jusqu'à « <id> OK ».
Calcule CHAQUE réponse avec Python (sympy) avant de l'écrire. Le contrôle ne recalcule que les égalités numériques.
Ne modifie ni `outil.*`, ni `l2.py`, ni `lx.py`, ni `prog/`. Aucun sous-agent, aucune base, rien dans /home/user/Educalcul.

## Figures (lx.py)
- Plan complexe : `PLAN("légende", points={"A":(2,1)}, fleches=[((0,0),(2,1))], segments=[((2,1),(-1,2))], cercle=2, R=4)` (orthonormé ; coordonnées dans [-R, R] horizontalement, [-0,7R ; 0,7R] verticalement).
- Graphe : `GRAPHE("légende", {"A":(0,0),"B":(4,0),"C":(2,3.2)}, [("A","B"),("B","C")])`. Orienté pondéré (Markov) : `oriente=True`, `[("A","B","0,3"),("B","A","0,4"),("A","A","0,7")]` (boucle = même sommet). Sommets écartés d'environ 4, 3 à 5 sommets, évite les arêtes qui se croisent ou traversent un sommet.
- Matrice : dans le texte `r"$A = " + MAT([1,2],[3,4]) + "$"` (marche aussi dans les choix, tableaux, explications). Jamais de matrice comme réponse NB : demander un coefficient, la trace, ou QCM.
- Configurations du plan (polygones réguliers, triangles) : kind="geometry" (voir figT.txt et `regular` pour les racines n-ièmes). Restes et algorithmes : TABLE(...) et PYTHON(...).
- Exigé : cours 4 éléments au moins (FIG, PYTHON) ; exercices 3 figures, une par quiz (x06 à x09 : 1 figure dans les exercices suffit, aucune obligatoire dans les quiz).

## Réponses
Mini-exercices : réponse = entier, décimal, fraction, `$\sqrt{2}$` ou oui/non (3 réponses libres au plus par cours). Un complexe, un couple, une matrice ou une congruence : demander la partie réelle, la partie imaginaire, le module, le reste, un coefficient. Dans les exercices et quiz, ces réponses passent en QCM ou TROUS (on demande les nombres).

## Le cours (bon professeur, élève de Terminale maths expertes)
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
« Quiz Terminale expertes : <titre du cours> » et « Quiz Terminale expertes : <titre du cours> (révisions) » (un peu plus exigeant). 10 questions chacun (QQ, QVF), 2 ou 3 QVF avec des vrais et des faux, au plus 2 questions de définition, au moins 6 à 2 étapes, au moins 1 figure par quiz (hors x06 à x09).
Aucun doublon entre quiz, cours, mini-exercices et exercices (changer les nombres ET la question).

## Écriture
- Français correct avec accents, tutoiement, phrases courtes, « on » pour les méthodes. Pas de tiret long, pas de Markdown, pas de HTML.
- Formules entre `$` seuls, en `r"..."`. Virgule : 3,5 dans le texte, `$3{,}5$` en formule. Milliers : `$12\,500$`. Fractions, ×, ÷, racines toujours en formule. « environ » ou `$\approx$` pour un arrondi, jamais `=`.
- Notations : `$\mathbb{R}$`, `$\mathbb{N}$` ; intervalle `$[-2 \,; 5[$`, `$]0 \,; +\infty[$` ; `$\forall x \in \mathbb{R}$`, `$\exists$`, `$\Rightarrow$`, `$\Leftrightarrow$` ; `$A \cup B$`, `$A \cap B$`, `$\overline{A}$`, `$A \times B$`, `$\sum_{k=1}^{n} k$`, `$v \circ u$` ; `$n!$`, `$\binom{n}{k}$` ; `$(u_n)$`, `$\lim_{n \to +\infty} u_n$` ; `$\ln x$`, `$\mathrm{e}^{x}$` ; `$f'(x)$`, `$f''(x)$` ; `$\int_{a}^{b} f(x)\,\mathrm{d}x$` ; `$\vec{u} \cdot \vec{v}$`, `$\|\vec{u}\|$`, `$\overrightarrow{AB}$`, point `$A(1 \,; -2 \,; 3)$`, vecteur `$\vec{u}\begin{pmatrix}1\\-2\\3\end{pmatrix}$` ; `$P_A(B)$`, `$P(X = k)$`, `$\mathcal{B}(n \,; p)$`, `$E(X)$`, `$V(X)$`, `$\sigma(X)$`.
- Tableau de signes : TABLE(["$x$", "$-\infty$", "", "$2$", "", "$+\infty$"], ["$x - 2$", "", "$-$", "$0$", "$+$", ""]), valeur interdite « || ». VARIATIONS : points, valeurs, sens "up"/"down" (pas de « || »).
- Python : PYTHON("""…""", "légende") dans le cours (exécutable, sans saisie, teste-le) ; dans un énoncé, bloc ``` sur ses propres lignes. Pas de trou dans un bloc de code : repères (A), (B). Code cité dans une phrase entre accents graves.

- Expertes : `$\mathbb{C}$`, `$\mathbb{Z}$`, `$\overline{z}$`, `$|z|$`, `$\arg(z)$`, `$\mathrm{e}^{\mathrm{i}\theta}$`, `$\mathbb{U}_n$` (si la leçon le nomme), `$a \equiv b \pmod{n}$`, `$a \mid b$`, `$\mathrm{PGCD}(a \,; b)$`, `$\pi_0 P^n$`.

## Ce qui est permis
Programme de maths expertes, plus la Première et la Terminale spé. Une notion d'un autre chapitre d'expertes n'est utilisée que s'il vient AVANT (id plus petit), et jamais enseignée deux fois.
Ordre : x01 complexes algébrique, x02 géométrique, x03 trigonométrie, x04 géométrie, x05 équations polynomiales, x06 divisibilité et congruences, x07 PGCD, x08 nombres premiers, x09 applications, x10 graphes, x11 matrices bases, x12 matrices avancées, x13 matrices et suites, x14 chaînes de Markov.
Interdit : hors programme (similitudes, déterminant d'ordre 3, valeurs propres nommées, théorème chinois, plus de 3 états pour Markov).

## Fautes à ne pas faire
1. Figure, légende, énoncé ou question suivante qui donne la réponse.
2. Question recopiée de l'exemple du cours ou répétée.
3. Explication sans calcul complet : refais tout le calcul en formule et donne le résultat.
4. Programme Python décoratif : il calcule une notion de la leçon et affiche quelque chose.
5. Propriété utilisée dans un exercice mais absente du cours.
6. Condition oubliée (entiers premiers entre eux pour Gauss et l'inverse modulo n ; p premier ne divisant pas a pour Fermat ; discriminant et coefficients réels ; z non nul pour un argument ; tailles compatibles et ad - bc non nul ; repère orthonormé direct) ; QCM à deux bonnes réponses.
7. « positif » inclut zéro : écrire « strictement » quand les bornes comptent.

## Avant de rendre
`check` OK, puis `python3 texte2.py <id>` (0 erreur), relis UNE fois `lu2/<id>.txt` en refaisant les calculs, corrige, puis `python3 chX_<id>.py && node outil.mjs check <id> && python3 expl.py <id> && python3 nu.py <id>` (expl.py a de fausses alertes).
Rapport : une ligne par chapitre (« <id> OK » ou ce qui bloque).
