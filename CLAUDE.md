# Educalcul : règles de travail

## Interface : toujours les composants du site
- Ne jamais créer un nouveau contrôle quand le site en a déjà un. Réutiliser :
  - `src/components/ui/GlassSegmentedControl.tsx` pour tout sélecteur à onglets / curseur (« slider » liquid glass) ;
  - `GlassButton`, `GlassIconButton`, `GlassCloseButton`, `GlassSwitch`, `GlassCheckbox`, `GlassRange` (curseur), `GlassDialog` (fenêtres), `GlassPopover` (panneau qui sort de son bouton) ;
  - champs de saisie : aucun style à écrire, la règle « Zones de texte verre » de `globals.css` s'applique dès qu'il y a une classe `rounded-*` (ou `.glass-field`) ;
  - `GlassChoice` pour tout ce qu'on choisit (réponse de quiz, étiquette à glisser, filtre, tuile, touche de clavier, pastille de couleur) : l'état passe par `tone`, jamais par des classes de couleur ; `GlassRadio` pour les boutons radio ;
  - jamais de `<button>` écrit à la main, sauf en-tête dépliable, ligne de liste et case de calendrier ;
  - boutons voisins : ils fusionnent seulement côte à côte ; dans un menu, mettre `data-glass-alone` sur le conteneur ;
  - `CheckMark` pour toute coche : le symbole seul, jamais dans un carré ou un rond ;
  - verre liquide : passer par ces composants (moteur dans `src/components/liquid-glass`, chargé par `ui/LiquidGlass.tsx`). Sans carte graphique, le même style est fait en CSS : garder les deux versions identiques ;
  - `PageHero` (en-tête des pages élève/parent, avec `emblem`), `AvatarWithBorder` (avatars), `StreakFlame` (flamme) ;
  - `Emblem3D` pour toute illustration (rubriques, titres de section, écrans vides) : les icônes plates `lucide` sont réservées aux boutons et aux petits repères dans le texte ;
  - `DashboardTile` (tuiles des tableaux de bord), `StateScreen` (page introuvable, erreur, accès refusé), `BadgeEmblem` (badges).
- Mêmes tailles et styles que les autres pages :
  - carte de section : `bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)]` ;
  - titre de section : `<h2 className="text-xl font-bold text-[var(--greek-blue)]">` précédé d'un emblème en relief `<Emblem3D kind="…" size={28} float={false} />` (jamais une icône plate) ;
  - sous-titre : `text-sm text-gray-500`.
- Tout doit être beau et utilisable sur téléphone ET ordinateur, en mode clair et sombre.

## Fluidité
- Animations d'ouverture à 60 images/s : seulement `transform` et `opacity`. Exception : la cloche (`GlassPopover`) garde l'animation d'origine de Liquid Glass (`opening: "grow"`), ne pas la réécrire. Le menu ☰ garde son ouverture simple.
- Pas d'animation infinie hors écran : les contours et titres animés sont mis en pause hors de la fenêtre (voir `AnimationGovernor`).
- Éviter les `backdrop-blur` sur de grandes surfaces qui défilent.

## Vérifier avant de pousser
`npx tsc --noEmit -p .`, `npx eslint src --max-warnings 0`, `npx vitest run`, `next build`.

## Suppressions : jamais sans demander
- Ne jamais supprimer de contenu (cours, exercices, quiz, dossiers, comptes, données) sans avoir d'abord LISTÉ ce qui va partir (nombre, titres, statut brouillon/publié, retouché à la main ou non, via `audit_logs`) et obtenu un accord explicite pour CETTE liste. « Supprime tout » ne suffit pas : montrer, puis demander, surtout pour les contenus publiés ou retouchés à la main.
- Toute suppression de cours, exercice, quiz ou dossier passe par la corbeille (table `trash_items`, 30 jours, remplie par le déclencheur `trash_capture` de la base) : ne jamais la contourner (pas de `TRUNCATE`, pas de désactivation du déclencheur). L'interface est `TrashButton` dans chaque page admin (cours, exercices, quiz).
- En cas de doute, vérifier en lecture seule et poser la question avant d'agir.
