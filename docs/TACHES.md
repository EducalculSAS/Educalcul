# Tâches à faire

Mémoire de travail : on retire une ligne dès qu'elle est corrigée et vérifiée.

## Plus tard, quand Ruben le dit
- **IA** : Mistral `mistral-5-nano`, sans modèle de secours, jamais essayé avec la vraie clé. Limites du compte (20 000 jetons/min, 0,83 requête/s) trop basses dès quelques élèves en même temps.
- **Mini-jeux vides** (sauf Mathador) : IA en panne jusque-là. Au redémarrage, créer d'abord les fiches du jour (165 à faire, 300 s par passage).
- **Mode sombre** : petits défauts, à voir avec Ruben.

## À décider par Ruben
- Compte enfant avec e-mail : créé confirmé sans preuve (un parent peut occuper l'adresse d'un tiers).
- Gratuit en 3ème et 4ème : aucun quiz jouable (les quiz ouverts sont sur des cours en brouillon).
- Fonctions coupées en base (inscriptions, ajout d'enfant, Calia, support, rapport IA) alors que le site les promet : les activer avant d'ouvrir.
- Parrainage et codes en % : la remise s'applique à toutes les échéances, l'écran parle du « prochain » abonnement.
- Clé d'accès perdue : aucune solution de repli pour le parent.
- Mentions légales : numéro de téléphone ; confidentialité : démo Calia et formulaire de contact à décrire.
- Historiques d'exercices et de quiz élève sans aucun lien : les relier ou les retirer.
- Enfants en trop : supprimer l'enfant gardé permet d'en choisir un autre.
- Stripe en mode réel : webhook (6 événements), portail client, pied de facture TVA, relances d'impayé.
- Le dépôt GitHub est PUBLIC : tout le code est visible. Le passer en privé (Settings > General) ; ne jamais y mettre de contenus ni de réponses. Les anciens JSON de contenu (avec réponses) et une capture d’écran restent dans l’historique git : seul le passage en privé, ou une réécriture de l’historique, les cache.
- Publier les cours de 5ème et de 6ème (46 cours, tous en brouillon, relus).
- Publier les cours de 2nde (20 cours, 100 exercices, 40 quiz, ids de cours 1749 à 1768, tous en brouillon, relus).
- Publier les cours de 1ère spé (20 cours, 100 exercices, 40 quiz, ids de cours 1769 à 1788, tous en brouillon, relus ; publier aussi leurs dossiers : cours 252 à 256, exercices 840 à 844, quiz 811 à 815).
- CGV : nommer le médiateur de la consommation (nom, adresse, site ; obligatoire pour vendre), dire que le rappel de reconduction vaut dès le trimestre, puis relecture par un juriste (accès immédiat demandé par une phrase et non une case ; résiliation derrière « Gérer votre abonnement », choix de Ruben).
- Droits des formules, gardés comme avant faute de décision : bulletin, alertes et e-mail hebdo (`lib/weeklyReport.ts`) ouverts à tous, gratuits compris ; gratuit : 1 mini-jeu par jour, révisions et corrections IA sans limite.
- Changement de formule : garder « sans remboursement » ou faire un vrai prorata.
- Quiz publiés sans cours, gardés à sa demande : 1502, 1487, 1565 (test), 1334, 1339, 1340, 1344, 1347.
- À retirer après accord : exercice 12334.
- Contenus des autres niveaux : tout est en brouillon alors que le site annonce « du CP à la Terminale ».
- `educalcul.vercel.app` suit la vieille branche `claude/project-thread-0w0m24` : à rattacher à `main` dans Vercel (Domains).

## Vu pendant les tests, à décider
- Export des données (RGPD) : il manque les résultats d'exercices et de quiz, la progression des cours, le forum et les tickets.
- 2FA enfant : « Un code a été envoyé » même si l'envoi échoue ; après le code, l'adresse est restée 8 s sur `/auth/2fa-verify` (à revérifier).
- L'exercice 20658 affiche à l'élève une adresse chingmath.fr dans sa description (contenu repris d'un autre site, à vérifier).
- L'admin mélange « tu » et « vous ».

## Rattrapage par variantes
- Mêmes exercices avec d'autres chiffres (`src/lib/variant`) : jamais essayé à l'écran ; couvre environ 90 contenus, tous en brouillon, aucun publié (ni problèmes rédigés, ni géométrie, ni calcul littéral).

## Abonnements
- Corrections d'audit du site entier (mot de passe oublié, suppression de compte, admin, élève, parent) : jamais essayées à l'écran ni avec de vrais e-mails.
- Jamais essayé à l'écran : enfants en trop (écran « en pause », fenêtre de choix du parent), et les corrections d'avant la mise en production (2FA sur les pages parent et élève, suppression d'un compte abonné, rétractation, impayé qui passe au gratuit).

## Contenus
- Rattrapage impossible faute de contenu similaire (l'élève est renvoyé au cours) : 27 exercices publiés (dont 26 sans cours) et 11 quiz publiés (dont 8 sans cours).
- Cours de 3ème sans étapes `.course-steps` : 1662, 1664, 1667, 1674, 1678, 1680, 1697.
- Exercices de 4ème sans cours : 28, dont 26 publiés (bilans, relatifs, puissances, simulation, réciproque de Pythagore).
- Sujets d'examen : les 4 exercices de brevet (20570 à 20573) sont prêts mais en brouillon ; la page Examens reste vide tant qu'ils ne sont pas publiés.

## À tester en réel
- Erreurs React #418 de novembre-décembre sur `/` : une cause corrigée (année du pied de page), le reste non expliqué ; surveiller Admin > Erreurs.
- Nouveaux parcours d'e-mail : confirmation à l'inscription, lien expiré, Google sur un compte jamais confirmé (le mot de passe posé par un tiers doit disparaître), mot de passe oublié d'un enfant par pseudo.
- Espaces testés à l'écran avec des comptes de test ; pas essayés : envoi d'un ticket, post au forum, Calia, mini-jeux autres que Mathador, usurpation de compte, écritures admin sur le contenu.
- « Exercice depuis une photo » : une vraie photo, jamais essayée avec la vraie IA.
- **Stripe (mode test)** : achat, changement de formule, résiliation, fin de période, renouvellement et rétractation vérifiés. Reste : carte refusée, essai de 7 jours, inscription Google payante. Le site et le webhook doivent utiliser le même compte Stripe. Pour ouvrir : clés réelles et webhook créé en mode réel.
- Arrivée des e-mails sur une vraie boîte ; connexion Google.

## Restes du test « élève »
- Cours jugés longs (6ème, 5ème à 7 leçons, 1ère 1770, 1772, 1778, 1781) : raccourcir ou scinder si Ruben le veut.
- Rendu à l'écran non vérifié (figures, textes à trous, saisie de « < » dans l'exercice 21345).

## Maths complémentaires et Première enseignement scientifique (brouillons, testés)
- Publier après un coup d'œil de Ruben (cours 1820 à 1843).

## Primaire (brouillons)
- CP à CM2 : 86 cours écrits et relus (ids 1844 à 1929), 8 exercices et 2 quiz chacun, tout en brouillon. À publier après un coup d'œil de Ruben, avec les dossiers de thème des 5 niveaux.
- Rendu à l'écran jamais vérifié ; voir d'abord « Se repérer » CP (1858, réécrit). Exercices réécrits par le relecteur : pas de troisième lecture.
- CM2 « angles » (1924) : mesure en degrés gardée (au programme joint), à confirmer.

## Après le passage à 8 exercices et 2 quiz par cours (fait sur tous les cours sauf le 1701)
- Quiz refaits (2 par cours, avec choix multiples) non relus par un second agent.
- Exercices ajoutés non relus par un second agent, rendu à l'écran non vérifié.
