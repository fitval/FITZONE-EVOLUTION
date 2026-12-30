-- Apple Santé (raccourci iPhone) : une clé par cliente, créée depuis l'app ; seule son empreinte SHA-256 est gardée.
-- Le raccourci envoie pas / poids / sommeil à la fonction sante-import (--no-verify-jwt, clé vérifiée par la fonction).
-- La cliente voit si sa clé existe et la supprime ; la création passe uniquement par la fonction. Une instruction par ligne.
create table if not exists public.sante_cles (id uuid primary key default gen_random_uuid(), client_id uuid not null unique references public.clients(id) on delete cascade, prefix text not null unique, key_hash text not null, created_at timestamptz not null default now(), last_used_at timestamptz, rl_window timestamptz, rl_count integer not null default 0);
alter table public.sante_cles enable row level security;
revoke all on public.sante_cles from anon, public, authenticated;
grant select (id, client_id, created_at, last_used_at) on public.sante_cles to authenticated;
grant delete on public.sante_cles to authenticated;
drop policy if exists sante_cles_lecture on public.sante_cles;
create policy sante_cles_lecture on public.sante_cles for select to authenticated using (get_my_client_id() is not null and client_id = get_my_client_id());
drop policy if exists sante_cles_suppr on public.sante_cles;
create policy sante_cles_suppr on public.sante_cles for delete to authenticated using (get_my_client_id() is not null and client_id = get_my_client_id());
create or replace function public.sante_cle_use(p_id uuid) returns integer language sql security definer set search_path = public as $$ update public.sante_cles set rl_count = case when rl_window = date_trunc('minute', now()) then rl_count + 1 else 1 end, rl_window = date_trunc('minute', now()), last_used_at = now() where id = p_id returning rl_count $$;
revoke execute on function public.sante_cle_use(uuid) from public, anon, authenticated;
grant execute on function public.sante_cle_use(uuid) to service_role;
