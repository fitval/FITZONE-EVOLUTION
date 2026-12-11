-- Programmes créés par le client lui-même dans l'app (FITZONE Light d'abord), à part des programmes du coach (table
-- programs), qu'ils ne peuvent ni lire ni modifier par ce biais. Même format de séances que programs.jours
-- (warmup / workout / cooldown), pour passer par le même moteur de séance.
-- Le client gère les siens (lecture, ajout, modification, suppression) ; au plus 30 programmes et 300 Ko par programme.
-- Son coach (et l'admin) les lit, pour suivre son activité ; il ne les modifie pas.
-- Appliquée dans le SQL Editor le 11/12/2026 ; testée en session simulée : création + relecture → 1 · 0 ; création au nom
-- d'un autre client refusée (row-level security).
-- Une instruction par ligne.
create table if not exists public.programmes_perso (id uuid primary key default gen_random_uuid(), client_id uuid not null references public.clients(id) on delete cascade, nom text not null check (length(nom) between 1 and 80), jours jsonb not null default '[]'::jsonb check (jsonb_typeof(jours) = 'array' and pg_column_size(jours) < 300000), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists programmes_perso_client_idx on public.programmes_perso (client_id);
alter table public.programmes_perso enable row level security;
revoke all on public.programmes_perso from anon, public;
grant select, insert, update, delete on public.programmes_perso to authenticated;
create or replace function public.nb_programmes_perso(p_client uuid) returns bigint language sql stable security definer set search_path = public as $$ select count(*) from public.programmes_perso where client_id = p_client $$;
revoke execute on function public.nb_programmes_perso(uuid) from public, anon;
grant execute on function public.nb_programmes_perso(uuid) to authenticated;
drop policy if exists programmes_perso_client_lecture on public.programmes_perso;
create policy programmes_perso_client_lecture on public.programmes_perso for select to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists programmes_perso_client_ajout on public.programmes_perso;
create policy programmes_perso_client_ajout on public.programmes_perso for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null and nb_programmes_perso(get_my_client_id()) < 30);
drop policy if exists programmes_perso_client_modif on public.programmes_perso;
create policy programmes_perso_client_modif on public.programmes_perso for update to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null) with check (client_id = get_my_client_id());
drop policy if exists programmes_perso_client_suppr on public.programmes_perso;
create policy programmes_perso_client_suppr on public.programmes_perso for delete to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists programmes_perso_coach_lecture on public.programmes_perso;
create policy programmes_perso_coach_lecture on public.programmes_perso for select to authenticated using (is_admin() or exists (select 1 from public.clients c where c.id = programmes_perso.client_id and c.coach_id = get_my_coach_id()));
