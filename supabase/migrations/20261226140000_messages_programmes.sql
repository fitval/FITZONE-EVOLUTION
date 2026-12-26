-- Messages programmés : le coach écrit un message et choisit la date et l'heure ; il part tout seul dans le tchat.
-- Lecture et gestion : le coach de la cliente (ou l'admin). L'envoi est fait par la fonction relances-auto (mode « programmes »).
-- Une instruction par ligne.
create table if not exists public.messages_programmes (id uuid primary key default gen_random_uuid(), coach_id uuid not null, client_id uuid not null references public.clients(id) on delete cascade, body text not null check (length(trim(body)) between 1 and 4000), envoyer_a timestamptz not null, statut text not null default 'attente' check (statut in ('attente', 'envoi', 'envoye', 'annule', 'erreur')), message_id uuid, erreur text check (erreur is null or length(erreur) <= 300), created_at timestamptz not null default now(), envoye_at timestamptz);
create index if not exists messages_programmes_a_envoyer_idx on public.messages_programmes (envoyer_a) where statut = 'attente';
create index if not exists messages_programmes_client_idx on public.messages_programmes (client_id, envoyer_a);
alter table public.messages_programmes enable row level security;
revoke all on public.messages_programmes from anon, public;
grant select, insert, update, delete on public.messages_programmes to authenticated;
drop policy if exists messages_programmes_lecture on public.messages_programmes;
create policy messages_programmes_lecture on public.messages_programmes for select to authenticated using (is_admin() or (get_my_coach_id() is not null and coach_de_client(client_id) = get_my_coach_id()));
drop policy if exists messages_programmes_ajout on public.messages_programmes;
create policy messages_programmes_ajout on public.messages_programmes for insert to authenticated with check (statut = 'attente' and message_id is null and (is_admin() or (get_my_coach_id() is not null and coach_id = get_my_coach_id() and coach_de_client(client_id) = get_my_coach_id())));
drop policy if exists messages_programmes_modif on public.messages_programmes;
create policy messages_programmes_modif on public.messages_programmes for update to authenticated using (statut = 'attente' and (is_admin() or (get_my_coach_id() is not null and coach_de_client(client_id) = get_my_coach_id()))) with check (statut in ('attente', 'annule') and message_id is null and (is_admin() or (get_my_coach_id() is not null and coach_de_client(client_id) = get_my_coach_id())));
drop policy if exists messages_programmes_suppr on public.messages_programmes;
create policy messages_programmes_suppr on public.messages_programmes for delete to authenticated using (is_admin() or (get_my_coach_id() is not null and coach_de_client(client_id) = get_my_coach_id()));
