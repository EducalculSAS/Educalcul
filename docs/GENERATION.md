# Générer du contenu en consommant peu (demandé par Ruben)

## Ce qui a coûté cher la dernière fois
1. Tout générer avant que Ruben ait validé le niveau, puis tout réécrire.
2. Plusieurs passes (réécriture, puis dosage, puis vérification).
3. Beaucoup de petits agents : chacun relit les consignes, et chaque rapport réveille le principal avec toute sa conversation.
4. L'enregistrement : le contenu est retapé par le modèle dans `execute_sql` (pas d'envoi de fichier sans clé de base, que Ruben n'a pas donnée).

## Méthode
1. **Un chapitre pilote**, que Ruben essaie. Rien d'autre avant son « oui ».
2. Les règles de niveau (`generation/niveau.md`) sont données dès le départ : une seule passe.
3. Rédaction (Sonnet) : **4 chapitres par agent**, un fichier par chapitre écrit en une fois ; l'agent vérifie ses réponses par script **avant de rendre**. Aucun message de relance. Rapport d'une ligne.
4. Au plus 4 ou 5 agents à la fois. Le principal répond aux rapports en une ligne, sans relire les contenus.
5. Enregistrement (Haiku, modèle le moins cher) : **une seule fois**, à la fin, environ 40 fichiers par agent, seulement les fichiers qui changent. Vérifier ensuite par empreintes (une requête), pas en relisant.
6. Grosse série : commencer une **nouvelle conversation**.

## Outils (`docs/generation/`, à copier dans le dossier temporaire)
`guide1.md` / `guide2.md` (format et écriture, 1ère / 2nde), `l2.py` (raccourcis du script de chapitre), `outil.ts.txt` (contrôle et SQL ; à renommer `outil.ts`), `pret1.py` (contrôle et génère), `maj.py` (transforme les ajouts en mises à jour). Les chemins écrits dedans sont à adapter. Aucun contenu ni réponse dans le dépôt (public).
