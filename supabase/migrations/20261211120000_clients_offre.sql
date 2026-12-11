-- Offre de chaque fiche : 'coaching' (accompagnement payant) ou 'light' (FITZONE Light, inscription libre).
-- 'coaching' par défaut → toutes les fiches existantes restent en coaching, rien ne change pour elles.
-- Dans l'app, l'offre 'light' s'affiche toujours « FITZONE Light ».
alter table public.clients add column if not exists offre text not null default 'coaching' check (offre in ('coaching', 'light'));
