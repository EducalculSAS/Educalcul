-- Le thème de saison est un réglage du site (app_settings, clé site_season), plus une préférence de compte :
-- plus rien ne lit users.season_preference. Suppression approuvée par l'administrateur (9 valeurs : 4 vides, 2 « auto »
-- des admins, 2 « classique », 1 « halloween »). La contrainte users_season_preference_check part avec la colonne.
alter table public.users drop column if exists season_preference;
