# Générer du contenu en consommant peu (demandé par Ruben)

## Ce qui a coûté cher la dernière fois
1. Tout générer avant que Ruben ait validé le niveau, puis tout réécrire.
2. Plusieurs passes (réécriture, puis dosage, puis vérification).
3. Beaucoup de petits agents : chacun relit les consignes, et chaque rapport réveille le principal avec toute sa conversation.
4. L'enregistrement : le contenu est retapé par le modèle dans `execute_sql` (pas d'envoi de fichier sans clé de base, que Ruben n'a pas donnée).

## Méthode
1. **Un chapitre pilote**, que Ruben essaie. Rien d'autre avant son « oui ».
2. Les règles de niveau (`generation/niveau.md` et `generation/regles-niveaux.md`) sont données dès le départ : une seule passe.
3. **Rédaction par Haiku**, 4 chapitres par agent, un fichier par chapitre écrit en une fois. Rapport d'une ligne.
4. **Relecture et vérification par Sonnet** (réponses recalculées par script, niveau contre `generation/niveau.md`), par petites corrections, jamais de réécriture complète. Pilote : si Sonnet doit refaire plus d'un tiers, le dire à Ruben (Haiku seul avait donné 4/10 en 2nde et 1ère).
5. **Enregistrement par script** : `pret1.py <ids>` puis `importer.py <ids>` (essai à blanc), et `--ecrire` (brouillons existants seulement ; les lignes à créer se font avant) avec une clé de base rangée dans les secrets de l'environnement, jamais dans le chat ni le dépôt ; tout en brouillon. Sans la clé : Haiku avec `execute_sql`, une seule fois, à la fin.
6. Grosse série : commencer une **nouvelle conversation**.

**Primaire (CP à CM2)** : tout est dans `generation/prim/GUIDE.md` (outil prêt depuis un clone).

## Outils (`docs/generation/`, à copier dans le dossier temporaire)
`guide1.md` / `guide2.md` (format et écriture, 1ère / 2nde), `l2.py` (raccourcis du script de chapitre), `outil.ts.txt` (contrôle et SQL ; à renommer `outil.ts`), `pret1.py` (contrôle et génère), `maj.py` (transforme les ajouts en mises à jour). Les chemins écrits dedans sont à adapter. Aucun contenu ni réponse dans le dépôt (public).

## Écriture des formules
Formules des titres et descriptions entre `$…$` ; les chiffres sont stylés à l'affichage (rien à écrire autour).

Après rédaction d'un niveau : test « élève » par un agent Sonnet (lit tout, note, retouche les seuls brouillons à problème).
