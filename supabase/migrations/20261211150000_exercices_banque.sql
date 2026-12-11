-- Banque d'exercices commune (FITZONE Light et coaching), distincte de la bibliothèque du coach (table exercises).
-- Contenu : noms, muscles et matériel (faits) relevés dans free-exercise-db (Unlicense) ; noms français et consignes
-- rédigés pour FITZONE. Aucune photo ni aucun texte repris.
-- Lecture : tout compte client ou coach connecté. Écriture : uniquement serveur / SQL Editor (aucune règle d'écriture).
-- doublon_coach : nom de l'exercice équivalent dans la bibliothèque du coach (sa vidéo passe alors en priorité).
-- Appliquée dans le SQL Editor le 11/12/2026 ; testée : visiteur non connecté refusé (42501), client connecté → 442 · 17 · 92.
-- Une instruction par ligne.
create table if not exists public.exercices_banque (id text primary key, nom text not null, muscle text not null, muscles_secondaires text[] not null default '{}', equip text, niveau text, type text, consignes text[] not null default '{}', doublon_coach text, source text not null default 'free-exercise-db', actif boolean not null default true, created_at timestamptz not null default now());
alter table public.exercices_banque enable row level security;
revoke all on public.exercices_banque from anon, public;
grant select on public.exercices_banque to authenticated;
drop policy if exists exercices_banque_lecture on public.exercices_banque;
create policy exercices_banque_lecture on public.exercices_banque for select to authenticated using (actif and (get_my_client_id() is not null or get_my_coach_id() is not null));
