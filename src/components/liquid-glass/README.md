# Verre liquide

Fichiers copiés de https://github.com/bilalgursen/liquid-glass (commit eb79ea7, licence MIT, voir LICENSE). **Ne pas les modifier** (sauf les ajouts ci-dessous).
Le site ne les utilise jamais directement : passer par les composants de `src/components/ui/` (GlassButton, GlassIconButton, GlassSegmentedControl,
GlassSwitch, GlassCheckbox, GlassRange, GlassDialog), qui les chargent à la demande via `LiquidGlass.tsx`.

Ajouts Educalcul, repérés par « Educalcul: » dans le code (à reporter en cas de mise à jour) :
- `data-glass-surface` et `data-glass-alone` (engine.ts) ;
- `prepareGlassEngine` : le programme graphique est compilé à côté de la page, sans la bloquer ;
- `QUALITY` : quelques dessins par image à l'ouverture d'une page, et moins de pixels si l'appareil ne suit pas (aussi dans controls/glass/runtime.ts).
- `COHESION.on: false` : les boutons voisins ne fusionnent plus entre eux (formes cassées sur iPhone).
- `glass-popup.tsx` n'est pas repris : redessiner le panneau à chaque image tombait à 30 images/s sur iPhone. Voir `ui/GlassPopover.tsx`.
