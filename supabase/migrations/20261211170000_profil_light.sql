-- Questionnaire FITZONE Light : réponses du membre et objectifs nutrition calculés dans l'app (Harris-Benedict révisée,
-- facteur selon les pas quotidiens, ajustement selon l'objectif, protéines 2 g/kg, lipides 0,8 g/kg ; règles du 11/12/2026).
-- Une ligne par client. Le client lit, crée et modifie la sienne ; son coach (et l'admin) la lit.
-- Les objectifs servent dans l'app quand le coach n'a fixé aucun objectif (table plans).
-- Appliquée dans le SQL Editor le 11/12/2026 ; testée : table créée, RLS active (1 · 1).
-- Une instruction par ligne.
create table if not exists public.profil_light (client_id uuid primary key references public.clients(id) on delete cascade, reponses jsonb not null default '{}'::jsonb check (jsonb_typeof(reponses) = 'object' and pg_column_size(reponses) < 20000), kcal_target integer check (kcal_target between 800 and 6000), protein_g integer check (protein_g between 0 and 500), carb_g integer check (carb_g between 0 and 1000), fat_g integer check (fat_g between 0 and 400), sante_signalee boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
alter table public.profil_light enable row level security;
revoke all on public.profil_light from anon, public;
grant select, insert, update on public.profil_light to authenticated;
drop policy if exists profil_light_client_lecture on public.profil_light;
create policy profil_light_client_lecture on public.profil_light for select to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists profil_light_client_ajout on public.profil_light;
create policy profil_light_client_ajout on public.profil_light for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists profil_light_client_modif on public.profil_light;
create policy profil_light_client_modif on public.profil_light for update to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null) with check (client_id = get_my_client_id());
drop policy if exists profil_light_coach_lecture on public.profil_light;
create policy profil_light_coach_lecture on public.profil_light for select to authenticated using (is_admin() or exists (select 1 from public.clients c where c.id = profil_light.client_id and c.coach_id = get_my_coach_id()));
