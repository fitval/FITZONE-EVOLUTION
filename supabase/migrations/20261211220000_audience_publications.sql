-- Public d'une publication : 'tous' (selon le profil : tous les membres si public, abonnés acceptés si privé)
-- ou 'amis' (seulement les amis : membres qui se suivent mutuellement, abonnements acceptés dans les deux sens).
-- Le coach de l'auteur et l'admin voient tout, pour la modération.
-- Une instruction par ligne.
alter table public.posts add column if not exists audience text not null default 'tous' check (audience in ('tous','amis'));
create or replace function public.sont_amis(autre uuid) returns boolean language sql stable security definer set search_path = public as $$ select get_my_client_id() is not null and exists (select 1 from public.commu_abonnements where suiveur = get_my_client_id() and suivi = autre and statut = 'accepte') and exists (select 1 from public.commu_abonnements where suiveur = autre and suivi = get_my_client_id() and statut = 'accepte') $$;
revoke execute on function public.sont_amis(uuid) from public, anon;
grant execute on function public.sont_amis(uuid) to authenticated;
create or replace function public.peut_voir_publication(auteur uuid, aud text) returns boolean language sql stable security definer set search_path = public as $$ select (get_my_client_id() is not null and auteur = get_my_client_id()) or is_admin() or (get_my_coach_id() is not null and coach_de_client(auteur) = get_my_coach_id()) or (case when aud = 'amis' then public.sont_amis(auteur) else public.peut_voir(auteur) end) $$;
revoke execute on function public.peut_voir_publication(uuid, text) from public, anon;
grant execute on function public.peut_voir_publication(uuid, text) to authenticated;
drop policy if exists posts_lecture on public.posts;
create policy posts_lecture on public.posts for select to authenticated using (public.est_membre() and public.peut_voir_publication(client_id, audience));
create or replace function public.peut_voir_post(p uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.posts where id = p and public.peut_voir_publication(client_id, audience)) $$;
create or replace function public.photo_publiee(p text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.posts where photos @> array[p] and public.peut_voir_publication(client_id, audience)) or exists (select 1 from public.communaute_profils where photo = p) $$;
