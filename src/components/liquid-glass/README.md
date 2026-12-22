# Verre liquide

Fichiers copiés de https://github.com/bilalgursen/liquid-glass (commit eb79ea7, licence MIT, voir LICENSE). **Ne pas les modifier** (sauf les ajouts ci-dessous).
Le site ne les utilise jamais directement : passer par les composants de `src/components/ui/` (GlassButton, GlassIconButton, GlassSegmentedControl,
GlassSwitch, GlassCheckbox, GlassRange, GlassDialog), qui les chargent à la demande via `LiquidGlass.tsx`.

Ajouts Educalcul, repérés par « Educalcul: » dans le code (à reporter en cas de mise à jour) :
- `data-glass-surface` et `data-glass-alone` (engine.ts) ;
- `prepareGlassEngine` : le programme graphique est compilé à côté de la page, sans la bloquer ;
- `QUALITY` : quelques dessins par image à l'ouverture d'une page, et moins de pixels si l'appareil ne suit pas (aussi dans controls/glass/runtime.ts).
- `sameRow` dans `cohere` : la fusion se fait seulement entre boutons côte à côte d'une même rangée ; jamais dans un menu (`data-glass-alone`) ni sur un panneau (`data-glass-surface`).
- `glass-popup.tsx` est repris tel quel : c'est l'animation d'origine de la cloche (`ui/GlassPopover.tsx`), voulue par Ruben. Ne pas la réécrire.
- `surfaceColorOf` superpose les fonds translucides (avant, un voile blanc à 5 % sur une carte sombre donnait un verre blanc) ; relecture des couleurs 700 ms après un changement de thème.
