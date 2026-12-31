# Générer le primaire (CP à CM2)

86 chapitres (un par « Chapitre » de `../programmes/math_program_<niveau>.json`) : pour chacun 1 cours, 8 exercices, 2 quiz, **tout en brouillon**. Validé par Ruben. Pilote en base : cp-01 « Les nombres jusqu'à 10 » (cours 1844).

## Démarrer (clone neuf, depuis la racine du dépôt)
```bash
npm ci
python3 docs/generation/prim/init.py                  # dossiers (sans doublon) + ids.json et chapitres.txt
python3 docs/generation/prim/publier.py <id> --essai  # contrôle, sans rien écrire
python3 docs/generation/prim/publier.py <id>          # insère en brouillon
```
- Dossier de travail, hors du dépôt : `../prim-travail/` (ou la variable `PRIM_TRAVAIL`). **Le dépôt est public : aucun chapitre, aucune réponse, aucune clé dedans.**
- La base s'appelle par REST sans clé dans les fichiers : le proxy de l'environnement l'ajoute (secret réseau de l'environnement). Sans lui, les appels répondent 401. « No API key » alors que le secret existe : mettre la clé publique (anon) dans `SUPABASE_APIKEY`.
- L'outil n'insère que : il ne modifie ni ne supprime rien. Un chapitre déjà écrit est ignoré ; une insertion interrompue se complète en relançant.

## Qui fait quoi (voir CLAUDE.md)
Haiku écrit (4 chapitres par agent), Sonnet relit et recalcule **avant l'insertion** (après, l'outil ne corrige plus : passer par de petits `UPDATE` sur les brouillons), le principal contrôle. Rapport : une ligne par chapitre.

## Rédacteur
Un chapitre = un fichier `ch_<id>.py` dans le dossier de travail. Ids : `chapitres.txt` (id | thème | chapitre | objectifs). Lire une fois : ce guide, `prim.py`, `../l2.py`, le programme du niveau.
1. Calculer les réponses avec Python, écrire le fichier en une fois.
2. `publier.py <id> --essai` jusqu'à « à blanc ».
3. Relire `out/<id>.json` (réponses, niveau), puis faire publier.

Forme du fichier :
```python
from prim import *
l1 = LECON("1. Titre", 10, [P("accroche"), NOTE("Règle", "…"), BALLES(("blue", n), caption="…"),
    *EXEMPLE("sujet", "énoncé", "étape 1", "étape 2", "étape 3"), EX(1), EX(2), WARN("erreur classique")],
    [MINI("question", reponse, "indice", "explication"), MINI(…)])
l4 = LECON("4. Récapitulatif", 5, [H("notion"), P("règle et exemple"), *CHECK("Je sais …", "Je sais …")])
e1 = EXO("titre", "description", "easy", TXT("situation", figure), QCM("énoncé", "bonne", ["f1", "f2", "f3"], "explication"), …)
q1 = QUIZ("titre", "description", QQ(…), QM(…), QVF(…), QN(…))
ECRIRE("cp-02", "description du cours", "easy", [l1, l2, l3, l4], [e1, …, e8], [q1, q2])
```

## Le niveau
- Uniquement les objectifs du chapitre et ce qui vient des chapitres précédents. Rien des chapitres ou années suivants. Lire les titres voisins pour ne pas empiéter.
- Mêmes méthodes et mêmes mots d'un niveau à l'autre (parties et tout, schéma en barres, unités, dizaines, centaines). CM1 : proportionnalité sans produit en croix ni tableau à croix.
- CP : phrases de moins de 10 mots, mots courants, petits nombres, beaucoup d'images. CE1 : très court. CE2, CM1 : phrases courtes. CM2 : proche de la 6ème.
- Tutoiement, prénoms et situations d'enfant. Pas de tiret long, pas de Markdown, pas de HTML dans les textes.
- Forme des contenus : `docs/STRUCTURE_COURS.md`.

## Cours (`difficulte` : "easy" du CP au CE2)
- 3 à 5 leçons, récapitulatif compris (CP : 3 ou 4). La dernière s'appelle « N. Récapitulatif ».
- Leçon : accroche `P`, règle `NOTE` (avec le pourquoi en mots simples), figure, `*EXEMPLE` en 3 étapes ou plus, 2 à 4 `MINI` placés par `EX(i)`, `WARN` (erreur classique).
- Texte par leçon, au moins : CP 250, CE1 350, CE2 500, CM1 700, CM2 900 caractères (5 fois ce minimum au plus).
- Mini-exercice : réponse = un nombre seul, une fraction, ou oui/non (« Réponds par oui ou non. »).
- Récapitulatif : `H(notion)` + règle + exemple, puis `*CHECK` de 2 à 6 « Je sais … ». Pas d'exercice.
- Figures : CP et CE1 3 au moins par cours, sinon 2.

## 8 exercices (3 easy, 3 medium, 2 hard), 4 à 8 questions (CP : 4 à 6)
Du facile au difficile, une vraie situation, 4 types au moins sur l'ensemble, titres différents.
- À privilégier : `QCM` (4 choix), `VF`, `RELIER` (3 ou 4 paires), `TRIER`, `ORDRE` (3 à 5 éléments donnés dans le bon ordre, un seul ordre possible), `DROITE`, `TROUS` (1 ou 2 trous courts, `[...]` hors des formules, variantes `a|b`), `MULTI`, `ERREUR` (dès le CE2).
- `NB` (saisie d'un nombre, sans unité) : CP 1 au plus par exercice, CE1 2.
- Figures (sur `TXT` ou `fig=` d'une question) : CP et CE1 5 au moins sur les 8 exercices, sinon 3.

## 2 quiz de 10 à 14 questions, qui couvrent à eux deux tout le cours
- 1 à 2 `QM` par quiz (3 à 6 options, 2 bonnes au moins, 1 fausse) ; ne pas écrire « plusieurs réponses » (le site l'affiche).
- Surtout `QQ`, 2 ou 3 vrai/faux (pas tous pareils), au moins une figure par quiz. CP et CE1 : 2 saisies au plus.
- Faux choix = erreurs classiques d'enfant. Explication = le calcul ou la raison, en une phrase.

## Figures : seulement si elles aident
- `FIG("légende", kind=…)`. Compter : `BALLES(("red", a), ("blue", b))`, `CASES(2, 5, n)` (boîte de 10). Tons : ink accent blue green red gray.
- `numberline`, `fraction`, `clock`, `tape` (schéma en barres), `bar`, `solid`, `geometry`, `gridpaint`. Catalogue avec exemples : `node docs/generation/prim/build.mjs ../prim-travail && node ../prim-travail/verif.mjs ../prim-travail figures` (après `init.py`).
- La figure, sa légende et le cours ne donnent jamais la réponse. Les nombres de la figure sont ceux de l'énoncé.
- Pas de dessin de pièce, de billet ni d'objet : des mots (« une pièce de 2 € ») ou `tape`.

## Écriture des nombres
Formules entre `$…$` en r"..." (`$7 \times 8 = 56$`), virgule `4{,}5` en formule et 4,5 dans le texte, unités hors formule, jamais de LaTeX nu. En CP, les nombres s'écrivent sans `$`.

## Fin d'un niveau
Test « élève » par un agent Sonnet (CLAUDE.md, `../regles-niveaux.md`). À la publication (accord de Ruben), publier aussi les dossiers de thème, créés en brouillon.

## Erreurs vues à la relecture (à donner au rédacteur)
- Réponse visible dans la leçon, la figure, sa légende ou la question précédente ; exercice qui recopie l'exemple résolu.
- Notion d'une année suivante (degrés en CE2, somme des angles ou symétrie centrale au primaire, lettres x ou a/b).
- Tableau ou figure cités mais absents ; courbe dont les points ne tombent pas sur une ligne (valeurs non affichées, illisibles).
- Explication creuse, énoncé sans toutes ses données, « hard » sans réflexion.
