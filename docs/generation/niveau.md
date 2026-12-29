# Réécrire un chapitre (2nde ou 1ère spé) : le niveau était trop faible
Dossier (cd dedans) : /tmp/claude-0/s/182609298333/scratchpad/gen. Aucun sous-agent, aucune base, rien dans /home/user/Educalcul.
Pour chaque chapitre <id> donné : réécris son script existant (`ch1_<id>.py` en 1ère, `ch2_<id>.py` en 2nde). Lis : ce fichier, `guide1.md` (1ère) ou `guide2.md` (2nde) pour le format et l'écriture, `prog/<id>.json`, le chapitre actuel `audit40/<id>.txt`, et la partie de ton chapitre dans `audit40/RAPPORT_*.md` (grep <id>). Les règles ci-dessous PRIMENT sur le guide.

Mêmes nombres de leçons et mêmes titres de leçons ; 5 exercices ; 2 quiz de 10. Tu peux garder ce qui est déjà bon.

## Cours
- Par leçon (hors récapitulatif) : 3 exemples résolus gradués, le dernier de niveau contrôle, rédigé comme sur une copie (phrase de justification, théorème cité, conclusion).
- Chaque capacité et démonstration du programme a sa méthode rédigée (cas difficiles compris : a<0, quotient, seuil, paramètre…).
- Mini-exercices : un vrai calcul, jamais une définition ni une lecture immédiate.

## Exercices (dans cet ordre)
1. easy : application directe des méthodes, 5 ou 6 questions, au moins 2 à deux étapes.
2. et 3. medium : 6 à 8 questions ENCHAÎNÉES d'une même situation ou étude.
4. et 5. hard : problèmes « type contrôle » de 8 à 10 questions enchaînées (le résultat d'une question sert plus loin), dont un contexte réel ou une étude complète, une question inverse (retrouver une inconnue, un paramètre) et, quand le thème s'y prête, Python à compléter (seuil avec while, somme, fonction).
- L'élève CHOISIT la méthode : ne donne ni la formule à utiliser, ni l'arbre, ni l'équation intermédiaire ; « On admet » interdit pour ce qu'il sait démontrer ; aucune réponse lisible dans l'énoncé, la figure, la légende ou la question suivante.
- Format fermé, rester exigeant : faire produire un nombre qui exige toute la méthode (jamais l'expression juste à choisir en QCM quand on peut demander ses coefficients en trous) ; `ORDRE` pour une démonstration de 6 à 8 lignes ; `ERREUR` sur une rédaction longue avec faute subtile vers la ligne 4 ou 5 ; distracteurs = vraies erreurs d'élèves, non éliminables en testant x=0.
- Nombres réalistes : fractions, racines, coefficients négatifs.

## Quiz
Au plus 2 questions de définition sur 10, au moins 6 avec 2 étapes de calcul ou un raisonnement, uniquement le chapitre, aucun doublon entre les deux quiz, le cours, les minis et les exercices (nombres différents).

## Justesse
Calcule CHAQUE réponse avec Python avant de l'écrire (sympy si besoin). Puis : `python3 chN_<id>.py && node outil.mjs check <id>` jusqu'à OK, `python3 texte2.py <id>` (0 erreur), relis une fois `lu2/<id>.txt` en refaisant les calculs, `python3 nu.py <id>`.
Rapport : une ligne par chapitre.

## Précisions
- Pas de trou dans un bloc de code : repères (A), (B) dans le code, trous dans le texte.
- En 2nde, pas de boucle for/while hors du chapitre qui les enseigne.
- Un chapitre n’utilise que les notions de sa classe et des chapitres précédents.

## Dosage des exercices (demande de Ruben : ni trop simple, ni trop dur, collé au cours). REMPLACE les nombres et niveaux donnés plus haut.
- Ex. 1 (easy) : 5 questions, application directe des exemples du cours, une étape chacune, mais jamais lisible sans calcul.
- Ex. 2 et 3 (medium) : 6 questions, type contrôle ordinaire : 2 faciles d'abord, puis 2 à 3 étapes.
- Ex. 4 (medium) : 6 ou 7 questions, un problème concret.
- Ex. 5 (hard) : 7 ou 8 questions au plus, un seul problème ; seules les 2 dernières sont difficiles ; les résultats intermédiaires sont donnés (« on admet que… ») pour qu'un élève bloqué continue.
- Jamais : une notion absente des leçons du chapitre, une méthode non montrée dans un exemple, deux paramètres à la fois, des calculs lourds à la main. Chaque question renvoie à un exemple précis du cours.
