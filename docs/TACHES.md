# Tâches à faire

Mémoire de travail : on retire une ligne dès qu'elle est corrigée et vérifiée.

## Plus tard, quand Ruben le dit
- **IA en panne** : Mistral refuse `labs-leanstral-1-5-1` (`lib/ai/models.ts`). Ruben ne veut pas de Mistral ; fournisseur à choisir avec lui. Touche Calia, réponses libres, mini-commentaires, analyse parent. Prévoir un secours qui se déclenche aussi quand le modèle est refusé (400/404).
- **Mini-jeux vides** (sauf Mathador) : même cause. Au redémarrage, créer d'abord les fiches du jour (165 à faire, 300 s par passage).
- **Mode sombre** : petits défauts, à voir avec Ruben.

## À décider par Ruben
- Le dépôt GitHub est PUBLIC : tout le code est visible. Le passer en privé (Settings > General) ; ne jamais y mettre de contenus ni de réponses.
- Publier les cours de 5ème et de 6ème (46 cours, tous en brouillon, relus).
- Publier les cours de 2nde (20 cours, 100 exercices, 40 quiz, ids de cours 1749 à 1768, tous en brouillon, relus), puis décider des 46 anciens quiz de 2nde (dossiers « Ancien - … », le 1502 est publié).
- Publier les cours de 1ère spé (20 cours, 100 exercices, 40 quiz, ids de cours 1769 à 1788, tous en brouillon, relus ; publier aussi leurs dossiers : cours 252 à 256, exercices 840 à 844, quiz 811 à 815), puis décider des 46 anciens quiz de 1ère spé (dossiers « Ancien - … », brouillons).
- CGV : nommer le médiateur de la consommation (nom, adresse, site ; obligatoire pour vendre), dire que le rappel de reconduction vaut dès le trimestre, puis relecture par un juriste (accès immédiat demandé par une phrase et non une case ; résiliation derrière « Gérer votre abonnement », choix de Ruben).
- Changement de formule : garder « sans remboursement » ou faire un vrai prorata.
- À retirer après accord : quiz 1565 (test, publié), 1492 (inéquations), 1487 (radicaux, publié), exercice 20505 (doublon de 20504), 12334 ; 89 anciens quiz de 5ème et 6ème (id <= 1640, brouillons), gardés pour l'instant à sa demande.
- Contenus des autres niveaux : tout est en brouillon alors que le site annonce « du CP à la Terminale ».
- `educalcul.vercel.app` suit la vieille branche `claude/project-thread-0w0m24` : à rattacher à `main` dans Vercel (Domains).

## Contenus
- Cours de 3ème sans étapes `.course-steps` : 1662, 1664, 1667, 1674, 1678, 1680, 1697.
- Quiz sans cours, 3ème : bilans 1488, 1494, 1506, 1512, 1517 ; notions absentes des cours 1492 (inéquations), 1505, 1515, 1516, 1520 ; 1565 est un quiz de test publié.
- Quiz sans cours, 4ème : bilans 802, 1528, 1533, 1538, 1543, 1548, 1553 ; notions absentes ou à vérifier 801, 1524, 1534, 1537, 1542, 1545 (réciproque de Pythagore), 1546, 1547.
- Exercices de 4ème sans cours : 28, dont 26 publiés (bilans, relatifs, puissances, simulation, réciproque de Pythagore).
- Sujets d'examen : les 4 exercices de brevet (20570 à 20573) sont prêts mais en brouillon ; la page Examens reste vide tant qu'ils ne sont pas publiés.

## À tester en réel
- « Exercice depuis une photo » : une vraie photo, jamais essayée avec la vraie IA.
- **Stripe (mode test)** : achat, changement de formule, résiliation, fin de période, renouvellement et rétractation vérifiés. Reste : carte refusée, essai de 7 jours, inscription Google payante. Le site et le webhook doivent utiliser le même compte Stripe. Pour ouvrir : clés réelles et webhook créé en mode réel.
- Arrivée des e-mails sur une vraie boîte ; connexion Google.

## Restes du test « élève »
- Anciens quiz de 5ème et 4ème sans cours (dont 826, 828, 838, 843) : hors programme, à retirer après liste et accord.
- Cours jugés longs (6ème, 5ème à 7 leçons, 1ère 1770, 1772, 1778, 1781) : raccourcir ou scinder si Ruben le veut.
- Réciproque de Pythagore (quiz 1545) absente du cours de 4ème.
- Rendu à l'écran non vérifié (figures, textes à trous, saisie de « < » dans l'exercice 21345).

## Maths complémentaires et Première enseignement scientifique (brouillons, testés)
- Publier après un coup d'œil de Ruben (cours 1820 à 1843) ; anciens quiz de ces deux niveaux encore là, à trier après liste et accord.

## Après le passage à 8 exercices et 2 quiz par cours (tout est fait, sauf le 1701)
- Surplus à trier après liste et accord : quiz au-delà de 2 (3ème, 4ème, 5ème, 1ère spé). Les 37 quiz sans cours restants sont publiés ou retouchés à la main : gardés (Ruben).
- Quiz de 5ème encore hors cours (brouillons) : ceux des cours 1706, 1707, 1729, 1736, 1738, à revoir.
- Exercices ajoutés non relus par un second agent, rendu à l'écran non vérifié.
