# Structure des contenus

À suivre pour tout nouveau cours, exercice ou quiz, de la 6ème à la 1ère spé. Référence : cours 1704 « Équations ».

## Le cours
- **3 à 5 leçons, récapitulatif compris.** Au-delà, faire deux cours. Un cours = un seul chapitre (`content_json[0].lessons`).
- Titres « 1. … », « 2. … », le dernier : « N. Récapitulatif ». Identifiants `c1-lesson-N`, mini-exercices `c1-ex-N` uniques dans le cours.

### Une leçon, toujours dans cet ordre
1. **Accroche** : une situation concrète, une ou deux phrases.
2. **Encadré bleu** (`course-callout course-callout-note`) : la définition, la propriété ou la méthode, avec le pourquoi.
3. **Figure** quand elle aide, avec sa légende (une par notion en géométrie, 2 au moins par cours).
4. **Exemple résolu** : encadré bleu avec l'énoncé, puis `.course-steps` de 3 à 6 étapes.
5. **Mini-exercices** (2 à 4), placés juste après ce qu'ils travaillent ; réponse courte au clavier (nombre, fraction, oui/non).
6. **Encadré jaune « Attention »** (`course-callout-warning`) : l'erreur classique.

Longueur : 1 500 à 4 500 caractères de texte. Deux notions dans une leçon : un `<h2>` pour la seconde.

### Le récapitulatif
Un `<h3>` par notion avec la règle et un exemple, puis `<h3>Ma check-list</h3>` et `<ul class="course-checklist">` de 2 à 6 points « Je sais … ». Pas d'exercice.

## Les exercices : 4 à 6 par cours
Exercices repris d'une source : méthode ChingMath, sous-titre = lien source.
Une vraie situation, puis 4 à 6 questions qui progressent, 3 types de questions au moins. Du facile au difficile. `text_input` = un nombre seul, l'unité est dans la question. L'énoncé et la figure ne donnent jamais la réponse.

## Les quiz : 1 ou 2 par cours, 10 questions environ
Surtout `single_choice` à 4 choix (les faux sont des erreurs classiques), 2 ou 3 vrai/faux, 2 figures au moins. `correctAnswer` est identique, au caractère près, à l'une des `options`. Plusieurs bonnes réponses : `multiple_choice`, `correctAnswer` = tableau d'options ; « Plusieurs réponses possibles » s'affiche tout seul, ne pas l'écrire dans l'énoncé.

## L'écriture
- Français simple, tutoiement, phrases courtes, pas de tiret long. Pas de Markdown ; vraies listes HTML.
- Formules entre `$…$`, jamais de LaTeX nu. Virgule décimale : `3,5` dans le texte, `$3{,}5$` en formule. Milliers avec une espace. Unités hors formule.
- Rester dans le programme officiel du niveau. Chaque explication donne le calcul complet.
- Tout nouveau contenu est en brouillon, rattaché à un cours, dans le dossier de son thème.

## Le circuit
Haiku écrit, un script contrôle (formules, figures, calculs, structure), Sonnet relit, Ruben publie.
