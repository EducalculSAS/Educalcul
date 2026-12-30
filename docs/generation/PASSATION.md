# Passation : génération du primaire (à envoyer à la nouvelle conversation)

Réponds-moi en français simple.

## Mission
Générer tout le primaire (CP, CE1, CE2, CM1, CM2) à partir des 5 programmes joints (copies dans `docs/generation/programmes/`). J'ai validé ces programmes. C'est la dernière génération de la v1 du catalogue.

- 1 cours par « Chapitre » du programme (86), rangé par « Thème » ;
- pour chaque cours : exactement **8 exercices** et **2 quiz** (10 à 14 questions, 1 à 2 à choix multiple) qui couvrent tout le cours ;
- même méthode d'un niveau à l'autre, rien hors programme ;
- **tout en brouillon**. Rien n'est publié sans mon accord.

## Avant de commencer
1. Le dépôt doit être à jour. Si `docs/generation/prim/` manque :
   `git fetch origin claude/dazzling-allen-e0ju2a && git merge FETCH_HEAD`
2. Lire, une fois : `CLAUDE.md`, `docs/generation/prim/GUIDE.md` (l'outil et les règles du primaire), `docs/GENERATION.md`, `docs/generation/niveau.md`, `docs/generation/regles-niveaux.md`, `docs/STRUCTURE_COURS.md`.
3. Utiliser le même environnement cloud (celui qui a la clé de la base en secret réseau) et le connecteur Supabase (projet `kygsmclnwuiocqyvzrvp`). Ne jamais demander ni afficher la clé.

## État au départ
- Dossiers des 5 niveaux déjà créés (thèmes en brouillon).
- Un seul chapitre écrit : CP « Les nombres jusqu'à 10 » (`cp-01`, cours 1844, exercices 21930 à 21937, quiz 1914 et 1915). Pas relu par un second agent, pas vu à l'écran : le relire en premier, il sert de modèle.
- Restent 85 chapitres. `init.py` puis `publier.py` ignorent ce qui est déjà écrit : on peut s'arrêter et reprendre.

## Façon de travailler
- Le modèle principal n'écrit ni code ni contenu : il donne les consignes et contrôle.
- Rédaction : `CLAUDE.md` dit « Haiku écrit, Sonnet relit ». Pour la 2nde et la 1ère, Haiku faisait de graves erreurs de maths et Sonnet a rédigé directement. Essayer Haiku sur un chapitre ; s'il faut en refaire plus d'un tiers, passer à Sonnet et me le dire.
- Peu de tokens : quelques agents, environ 4 à 8 chapitres chacun, consignes dans un fichier, rapport d'une ligne par chapitre.
- Relire et recalculer **avant** l'insertion : l'outil ne fait qu'insérer.
- La limite de 5 heures sera sans doute atteinte : relancer les mêmes agents ensuite.
- À la fin de chaque niveau : un agent Sonnet fait le test « élève » de ce niveau, retouche les seuls brouillons à problème, et ajoute les leçons apprises dans `regles-niveaux.md`.

## Fin
- Compter en base : par cours, 8 exercices et 2 quiz, tous en brouillon.
- Mettre à jour `docs/TACHES.md`.
- Me donner la liste de ce qui n'a pas été vérifié (dont le rendu à l'écran).

## Règles à ne pas oublier
- Aucune suppression sans m'avoir montré la liste et obtenu mon accord (corbeille seulement).
- Aucun contenu, aucune réponse, aucune clé dans le dépôt : il est public.
- Pas de pull request. Rien sur `main` sans mon accord.
