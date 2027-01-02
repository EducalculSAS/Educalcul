# Educalcul : règles de travail

## Interface : toujours les composants du site
- Ne jamais créer un nouveau contrôle quand le site en a déjà un. Réutiliser :
  - `src/components/ui/GlassSegmentedControl.tsx` pour tout sélecteur à onglets / curseur (« slider » liquid glass) ;
  - `GlassButton`, `GlassIconButton`, `GlassCloseButton`, `GlassSwitch`, `GlassCheckbox`, `GlassDialog` (fenêtres), `GlassPopover` (panneau qui sort de son bouton) ;
  - `GlassMenu` (menu d'actions, « … » ou « Nouveau ») dès qu'il y aurait plus de deux boutons côte à côte : au plus l'action principale visible, le reste dans le menu (pas dans un tableau qui défile, il serait coupé). Exception voulue par Ruben, à garder : les fiches de contenu admin (voir, modifier, puis « … » tout à droite, les flèches d'ordre dedans) et la liste des utilisateurs (profil, bannir, puis « … » tout à droite) ;
  - champs de saisie : aucun style à écrire, la règle « Zones de texte verre » de `globals.css` s'applique dès qu'il y a une classe `rounded-*` (ou `.glass-field`) ;
  - `GlassChoice` pour tout ce qu'on choisit (réponse de quiz, étiquette à glisser, filtre, tuile, touche de clavier, pastille de couleur) : l'état passe par `tone`, jamais par des classes de couleur ; `GlassRadio` pour les boutons radio ;
  - jamais de `<button>` écrit à la main, sauf en-tête dépliable, ligne de liste et case de calendrier ;
  - boutons voisins : ils fusionnent seulement côte à côte ; dans un menu, mettre `data-glass-alone` sur le conteneur ;
  - `CheckMark` pour toute coche : le symbole seul, jamais dans un carré ou un rond ;
  - `CrossMark` pour toute croix, au même trait : jamais `XCircle` ni de rond autour (`GlassCloseButton` et `GlassIconButton icon={X}` le font déjà) ;
  - verre liquide : passer par ces composants (moteur dans `src/components/liquid-glass`, chargé par `ui/LiquidGlass.tsx`). Au repos, les boutons sont en CSS ; le moteur ne prend un bouton qu'au survol ou au toucher (`useArmed`), pour que rien ne change ni ne se fige au rechargement. Garder les deux versions identiques. Ne jamais couper le verre parce qu'une page se fige : c'est la page qu'il faut alléger (ce filet avait privé Ruben du verre pendant 7 jours) ;
  - `PageHero` (en-tête des pages élève/parent, avec `emblem`), `AvatarWithBorder` (avatars), `StreakFlame` (flamme) ;
  - `Emblem3D` pour toute illustration (rubriques, titres de section, écrans vides) : les icônes plates `lucide` sont réservées aux boutons et aux petits repères dans le texte ;
  - `DashboardTile` (tuiles des tableaux de bord), `StateScreen` (page introuvable, erreur, accès refusé), `BadgeEmblem` (badges).
- Mêmes tailles et styles que les autres pages :
  - carte de section : `bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)]` ;
  - titre de section : `<h2 className="text-xl font-bold text-[var(--greek-blue)]">` précédé d'un emblème en relief `<Emblem3D kind="…" size={28} float={false} />` (jamais une icône plate) ;
  - sous-titre : `text-sm text-gray-500`.
- Tout doit être beau et utilisable sur téléphone ET ordinateur, en mode clair et sombre.
- À l'écran, l'essentiel seulement (demandé par Ruben) : pas de sous-titre, d'explication ni de pastille qui n'aide pas à agir (« une fois par jour »…).
- Les maths s'affichent en LaTeX (`components/mentalMath/Tex.tsx`). L'accueil est entièrement beige, sans blanc (`.home-cream`).

## Fluidité
- Animations d'ouverture à 60 images/s : seulement `transform` et `opacity`. Exception : la cloche (`GlassPopover`) garde l'animation d'origine de Liquid Glass (`opening: "grow"`), ne pas la réécrire. Le menu ☰ garde son ouverture simple.
- Pas d'animation infinie hors écran : les contours et titres animés sont mis en pause hors de la fenêtre (voir `AnimationGovernor`).
- Affichage instantané : après une action, modifier la liste tout de suite, puis revenir en arrière avec un message si le serveur refuse ; jamais de `reload` ni de liste vidée pour se rafraîchir. Bibliothèques admin : `components/admin/content/useContentList.ts` (relecture discrète toutes les 20 s).
- Filtre, tri, recherche : en mémoire quand toute la liste est déjà chargée ; sinon garder l'ancienne liste à l'écran et ignorer les réponses en retard. Jamais de `loading.tsx` ni de squelette (visible à chaque rechargement, refusé par Ruben) : la page arrive complète, ses premières données chargées par le serveur (`initial…` en props) ; un indicateur éventuel n'apparaît qu'après 400 ms (`appear-late`). Pages serveur : requêtes indépendantes dans un `Promise.all`, contrôles d'accès lancés ensemble. Compter des lignes : `select("id", { count, head })`, jamais `"*"` (la base relirait tout le contenu).
- Liens des espaces connectés : `components/AppLink.tsx`, jamais `next/link`. La page y est préchargée au survol ou au toucher, pas à l'affichage du menu (16 liens réveillaient 32 fois le serveur).
- Gros moteurs (`mathlive`, `mathjs`, `jsxgraph`, `maplibre`) : jamais dans un import direct d'une page ou d'un lecteur, toujours à la demande (`MathInput`, `lib/lazyMathGraph.ts`). Un type pris dans un fichier d'éditeur admin s'importe avec `import type`, sinon tout l'éditeur part chez l'élève.
- Longue liste de fiches : `components/ui/ProgressiveList.tsx` (24 fiches, la suite en défilant), jamais 400 fiches d'un coup ; grille derrière une fenêtre : `ui/Frozen.tsx`.
- Bande qui défile en largeur : toujours `overflow-x-auto overflow-y-hidden`, sinon elle bouge aussi en hauteur.
- Éviter les `backdrop-blur` sur de grandes surfaces qui défilent.

## Vérifier avant de pousser
`npx tsc --noEmit -p .`, `npx eslint src --max-warnings 0`, `npx vitest run`, `next build`.

## Suppressions : jamais sans demander
- Ne jamais supprimer de contenu (cours, exercices, quiz, dossiers, comptes, données) sans avoir d'abord LISTÉ ce qui va partir (nombre, titres, statut brouillon/publié, retouché à la main ou non, via `audit_logs`) et obtenu un accord explicite pour CETTE liste. « Supprime tout » ne suffit pas : montrer, puis demander, surtout pour les contenus publiés ou retouchés à la main.
- Toute suppression de cours, exercice, quiz ou dossier passe par la corbeille (table `trash_items`, 30 jours, remplie par le déclencheur `trash_capture` de la base) : ne jamais la contourner (pas de `TRUNCATE`, pas de désactivation du déclencheur). L'interface est `TrashButton` dans chaque page admin (cours, exercices, quiz), sans page dédiée (demandé par Ruben).
- En cas de doute, vérifier en lecture seule et poser la question avant d'agir.

## Code simple et facile à reprendre (demandé par Ruben, vaut aussi pour les sous-agents)
- But : une personne ou une IA trouve et corrige un problème en quelques minutes.
- Un fichier = un rôle, nom clair, dans le dossier de sa rubrique (`components/admin/users/…`). Viser moins de 300 lignes ; un gros fichier que l'on modifie est découpé au passage, sans changer son comportement.
- Une règle ou un calcul à un seul endroit (`src/lib`), réutilisé partout. Chercher l'existant avant d'écrire ; retirer le code mort que l'on rencontre.
- La solution la plus courte qui marche : pas de couche, d'option ou de dépendance « au cas où ».
- Commentaire seulement pour expliquer un « pourquoi » qui ne se voit pas, en une ou deux lignes.
- Corriger la cause, pas le symptôme ; un petit test pour chaque règle importante.
- Recopier cette section dans les consignes de chaque sous-agent.

## Façon de travailler (demandée par Ruben)
- Répondre à Ruben en français simple. Tout va dans `main`, sans PR. Rien ne se publie sans son accord.
- Répartition des rôles : le modèle principal s'occupe du général (plan, décisions, intégration, contrôles) ; **Haiku écrit le contenu** (cours, exercices, quiz), **Sonnet le relit** et corrige ; **Sonnet écrit tout le code**. Le principal n'écrit ni code ni contenu : il donne les consignes, contrôle le résultat et met en ligne.
- Peu de tokens : un script avant un agent ; peu d'agents, consignes dans un fichier, rapport de quelques lignes ; exporter la base en un seul `execute_sql` (le gros résultat s'enregistre sur le disque) puis analyser par script ; corriger par petits `replace` SQL, jamais en renvoyant un cours entier.
- Mémoire : ce qui reste à faire est dans `docs/TACHES.md` (importé ci-dessous). Tâche finie = on RETIRE sa ligne. Nouveau problème = on ajoute une ligne. Si l'architecture change, corriger la carte ci-dessous dans le même commit.
- Avant de générer des cours, exercices ou quiz : lire et suivre `docs/GENERATION.md` (peu de tokens, un pilote validé d'abord), à recopier aux agents.
- L'auto mode peut bloquer une écriture : ne pas contourner, demander à Ruben.

@docs/TACHES.md

## Architecture (où vit quoi)
Next.js App Router (React, Tailwind v4) dans `src/`, Supabase (base, comptes), Stripe (paiement), Vercel (site + 2 crons). Schéma : `supabase/schema/*.sql`, changements : `supabase/migrations`, types : `src/types/database.ts`.

**Socle**
- `src/proxy.ts` : garde de toutes les pages et routes (connexion, rôle, IP et 2FA admin, fonctions coupées). `lib/apiAuth.ts` : même contrôle dans les routes.
- `lib/featureFlags.ts` + `featureCatalog.ts` : fonctions coupables par l'admin. `maintenance` à `true` = site OUVERT. `signups` coupé = boutons « Inscriptions bientôt ouvertes » (`components/public/SignupButton.tsx`).
- `lib/supabaseClient.ts` (`supabaseAdmin`, clé `SUPABASE_SERVICE_ROLE`). Des tables sans règle RLS, c'est voulu : tout passe par le serveur.
- Pages publiques en ISR (6 h) : `lib/revalidatePublic.ts` les rafraîchit.

**Comptes** : `app/auth/*`, `app/api/auth/*` (inscription, Google, clés d'accès, 2FA), `lib/emailVerification.ts`, `lib/signupSession.ts`.
**Sessions** : durées dans `lib/sessionDurations.ts` ; sans signal de présence depuis 17 min, le serveur révoque la session (`lib/sessionExpiry.ts`, `proxySession.ts`, lectures du proxy dans `proxyChecks.ts`).
**Présence et position** : `lib/usePresencePing.ts` (monté par `SessionStillHereModal`, signal toutes les 2 min) → `api/user/track-login` → `lib/ipGeo.ts` (position estimée par l'IP, imprécise) → carte de `admin/users` (`components/admin/users/`).

**Abonnements**
- Paiement : `api/create-checkout-session`, `api/webhooks/stripe` ; prix : `lib/stripeCatalog.ts` (retrouvés par clé, `stripe_price_id` vide en base = normal) ; durées : `lib/billingPeriods.ts`.
- Droits : `lib/subscriptionLive.ts` (abonnement valable ?) et `lib/access/` : `rules.ts` (règles par formule, `features.rules` en base, défauts du gratuit = seule définition), `account.ts` (formule d'un compte), `content.ts` (cours, exercices, quiz ouverts ; gratuit = 1re leçon du 1er cours de chaque dossier, contenu sans cours = verrouillé), `lessons.ts`, `quota.ts` (limites par jour). Toujours contrôlé par le serveur. Un enfant lié lit TOUJOURS l'abonnement de son parent. Réglage admin : `api/admin/plan-rules`.
- Enfants en trop (Family → Solo ou gratuit) : `lib/access/childSeats.ts` (règle : choix définitif en formule payante) et `childSeatsStore.ts` ; l'enfant en pause a des droits nuls, les routes d'activité le refusent (`apiAuth.ts`). Carte refusée = retour immédiat au gratuit (voulu).
- `lib/stripeSync.ts` : si le webhook manque, les abonnements échus sont relus chez Stripe (tâche du matin, espace parent) avec la même règle que le webhook.
- `lib/trialEligibility.ts` : essai de 7 jours une seule fois. Changement de formule : l'ancienne s'arrête sans remboursement ; vers la gratuite, à la fin de la période payée.
- `lib/withdrawal.ts` (rétractation 14 jours), `referral.ts`, `adminGrantSubscription.ts` (formule offerte), `planFeatures.ts` et `pricingConfig.ts` (textes et réglages des tarifs).
- Webhook : toute écriture passe par `lib/mustSucceed.ts` (500, Stripe réessaie) ; un effet non répétable par `lib/stripeOnce.ts`.
- Admin : temps offert `lib/adminFreeTime.ts` (abonné Stripe : `postponeCharge.ts`), « facturé » `adminBilledSubscription.ts`.
- Droits réglables : `lib/access/` (règles, calcul pur `openContent.ts`, repris par l'aperçu admin, préréglages, résumé). Admin > Abonnements : `components/admin/subscriptions/` (un dossier par onglet), états d'un abonnement `lib/subscriberStatus.ts`.
- TVA non applicable : ne pas créer de taux de TVA dans Stripe.

**E-mails** : `lib/mailer.ts` (Gmail, environ 500 par jour), `emailTemplates.ts`, `docs/EMAILS.md`. Crons : `api/cron/daily-morning` (ménage, passage de classe, e-mails) et `daily-evening` (alertes aux parents).

**Contenus** (cours, exercices, quiz)
- Catalogue élève : `lib/childCatalog*.ts`, `levelAccess.ts`. Niveaux : valeurs de `lib/constants.ts` (`3eme`, jamais « 3ème ») ; toute écriture passe par `normalizeLevelValue`. Seul `status` compte (`is_published` n'est pas lu).
- Cours supprimé : ses dossiers d'exercices et de quiz restent, marqués `deleted_course_id` (« Cours supprimé ») ; restaurer le cours relie tout (déclencheurs `keep_folders_on_delete`, `relink_folders_on_restore`).
- Côté élève seulement, les exercices et quiz d’un cours sont regroupés dans un dossier au nom du cours, à l’affichage (rien en base) : `lib/courseFolders.ts`.
- Ordre : `display_order` du dossier, puis `chapter_order` (repart à 10 dans chaque dossier).
- Couvertures : générées par `scripts/covers/render.mjs` (titres et formules dans `covers.mjs`), envoyées dans le stockage `uploads/covers/`. Un exercice ou un quiz sans image reprend celle de son cours.
- Lecteurs : `components/viewers/{CourseViewer,CourseInlineBlocks,ExerciseViewer,QuizViewer,CodeEditor}.tsx`. Code : `lib/runCode.ts`, `pyodideInteractive.ts`, `judgeCode.ts`.
- Correction par le serveur : `api/child/{exercises,quizzes}/[id]/grade`, `lib/structuredGrading.ts`, `mathAnswerCheck.ts` (exact, sans IA), `gradeFreeAnswer.ts` (IA en dernier recours). La note est celle d'avant la correction : premier verdict par question (`gradedAnswers.ts`, un second essai seulement avec « Vérifier »), puis premier essai noté, la suite est de l'entraînement (`attemptNote.ts`, choix mélangés : `attemptOrder`). Un raté se rattrape en réussissant du premier coup un autre contenu similaire du même cours, sans IA (`recovery.ts`, `recoveryStore.ts`). Quand le code sait tout recalculer, le même contenu avec d'autres chiffres, à la volée (`lib/variant/`, `lib/variants.ts`).
- Examens : `app/child/examens`, `lib/examPlan.ts` ; un sujet = exercice publié avec l'interrupteur « Sujet d'examen » (`category = "examen"`).
- Structure d'un cours, d'un exercice et d'un quiz : `docs/STRUCTURE_COURS.md`, à suivre pour tout nouveau contenu (référence : cours 1704). Ne pas recréer les cours 1657, 1686, 1687, ni le niveau `terminale-generale`.

- Figures : moteur `lib/figures` (redessine aussi les figures déjà enregistrées). Couleurs dans `svg.ts` ET `--ef-*` de `globals.css` ; `fitFrame` agrandit le cadre pour qu'aucun texte ne soit coupé (test `figureFrame`). Tableaux : `.math-table` dans `globals.css`, centrés.

**Élève** : `app/child/*` ; parcours `lib/learningPath.ts`, révisions `srs.ts` et `reviewSession.ts`, statistiques `studentStats.ts`.
**Temps passé** : signal des lecteurs (`viewers/useStudyTime`) → `api/child/study-time` → table `study_time` ; calculs `lib/studyTime.ts`, lecture `studyTimeStore.ts`.
**Parent** : `app/parent/*`, bulletin `lib/bulletin.ts`, lien de suivi `app/suivi/[token]`, alertes `parentAlerts.ts`.
**Automatismes** (calcul mental par classe, sans IA ; le mini-jeu « Calcul mental » est autre chose) : `/automatismes` (public, ancien `/calcul-mental` redirigé) et `/child/automatismes`, calculs `lib/mentalMath/*` (`kinds/` = fabriques de questions, `progression.ts` = compétences et bornes par classe), écrans `components/mentalMath`.
Réglages admin > Automatismes (`app_settings`, clé `mental_math`), fonction coupable `mental_math`.
**Mini-jeux** : `lib/minigames/*`, `api/child/minigames`, `components/minigames`. Tout est calculé, sans IA : trois jeux de grille (`puzzles/` : Fil d'Ariane, Temples, Parcelles, même grille pour tous par jour et par cycle, déroulé commun `PuzzleGame`, un indice toutes les 15 s donné par le serveur : `puzzles/hint.ts`) et Mathador. Réglages admin : `app_settings`, clé `minigames`.
**Forum** : `api/forum`, `components/forum`, filtre `lib/forumFilter.ts`.
**Support** : `api/support` ; la priorité vient de la formule, jamais du navigateur.
**IA** : Mistral `mistral-5-nano`, sans secours (`lib/ai/models.ts`), appels `lib/llm.ts` et `llmCore.ts`. Calia : `api/child/ai-tutor`, `api/calia/*`, garde-fou « ne donne pas la réponse » `lib/calia/answerGuard.ts`. Admin : la seule génération par IA est « Exercice depuis une photo » (`api/admin/exercise-photo`, `lib/ai/exerciseFromPhoto.ts`, Anthropic, `ANTHROPIC_API_KEY`), toujours en brouillon ; ne pas remettre les autres.
**Actions en masse admin** (cases, déplacer, corbeille, dossier supprimé avec son contenu) : `api/admin/content-bulk`, `lib/contentItems.ts`, `components/admin/content/BulkActions.tsx`.
**Admin** : `app/admin/*`, `components/admin/*`, `api/admin/*` ; journal `lib/auditLog.ts`, corbeille `lib/trash.ts`. Le niveau « support » a tous les droits, seuls des menus lui sont masqués (`lib/adminMenus.ts`).
**Public** : `app/{page,offres,tarifs,faq,programmes,…}`, briques `components/public`. CGU, CGV, mentions : textes en base (`legal_pages`), modifiables dans admin > Juridique. Avis : table `manual_reviews`, recopiés de Trustpilot.
**Style** : `components/ui/Glass*`, moteur `components/liquid-glass`, thème `lib/theme.ts` (le sombre ne concerne que les espaces connectés).

Tester en local sans secrets : `next build` demande `SUPABASE_SERVICE_ROLE` (pas `…_KEY`) et une base joignable, même fausse.

Tester à l'écran les espaces connectés depuis le cloud : le proxy remplace le jeton de l'utilisateur par la clé de la base, il faut donc un petit relais local (hors dépôt) qui répond à `/auth/v1/user` d'après le `sub` du jeton. Comptes `test-audit-*@example.com`, aucun e-mail configuré, supprimés à la fin sans toucher au journal d'audit.
