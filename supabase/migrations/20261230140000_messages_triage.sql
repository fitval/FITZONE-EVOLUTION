-- Tri des conversations : pour chaque cliente dont le dernier message attend une réponse, l'IA (fonction tri-messages)
-- donne une priorité (1 urgent, 2 à traiter, 3 pas pressé), une raison courte et une ou deux réponses proposées.
-- Écrit uniquement par la fonction (clé secrète). Le coach de la cliente (ou un admin) lit et efface. Une instruction par ligne.
create table if not exists public.messages_triage (client_id uuid primary key references public.clients(id) on delete cascade, coach_id uuid, message_id uuid not null, priorite smallint not null check (priorite between 1 and 3), raison text not null default '', suggestions jsonb not null default '[]'::jsonb, updated_at timestamptz not null default now());
alter table public.messages_triage enable row level security;
revoke all on public.messages_triage from anon, public, authenticated;
grant select, delete on public.messages_triage to authenticated;
drop policy if exists messages_triage_lecture on public.messages_triage;
create policy messages_triage_lecture on public.messages_triage for select to authenticated using ((get_my_coach_id() is not null and coach_de_client(client_id) = get_my_coach_id()) or is_admin());
drop policy if exists messages_triage_suppr on public.messages_triage;
create policy messages_triage_suppr on public.messages_triage for delete to authenticated using ((get_my_coach_id() is not null and coach_de_client(client_id) = get_my_coach_id()) or is_admin());
