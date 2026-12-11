-- Communauté : profil public ou privé, demandes d'abonnement.
-- Profil public : tout membre voit ses publications ; le suivre est immédiat.
-- Profil privé : un membre envoie une demande (statut 'attente') ; en l'acceptant, le profil privé
-- passe la demande à 'accepte' et s'abonne en retour : les deux voient alors les publications de l'autre.
-- Le pseudo, la photo de profil et la bio restent visibles de tous les membres (pour pouvoir envoyer une demande).
-- Le coach de l'auteur et l'admin voient tout, pour la modération.
-- Une instruction par ligne.
alter table public.communaute_profils add column if not exists prive boolean not null default false;
alter table public.commu_abonnements add column if not exists statut text not null default 'accepte' check (statut in ('attente','accepte'));
create or replace function public.est_prive(c uuid) returns boolean language sql stable security definer set search_path = public as $$ select coalesce((select prive from public.communaute_profils where client_id = c), false) $$;
revoke execute on function public.est_prive(uuid) from public, anon;
grant execute on function public.est_prive(uuid) to authenticated;
create or replace function public.peut_voir(auteur uuid) returns boolean language sql stable security definer set search_path = public as $$ select (get_my_client_id() is not null and auteur = get_my_client_id()) or is_admin() or (get_my_coach_id() is not null and coach_de_client(auteur) = get_my_coach_id()) or not public.est_prive(auteur) or (get_my_client_id() is not null and exists (select 1 from public.commu_abonnements a where a.suiveur = get_my_client_id() and a.suivi = auteur and a.statut = 'accepte')) $$;
revoke execute on function public.peut_voir(uuid) from public, anon;
grant execute on function public.peut_voir(uuid) to authenticated;
create or replace function public.peut_voir_post(p uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.posts where id = p and public.peut_voir(client_id)) $$;
revoke execute on function public.peut_voir_post(uuid) from public, anon;
grant execute on function public.peut_voir_post(uuid) to authenticated;
create or replace function public.demande_recue(de uuid) returns boolean language sql stable security definer set search_path = public as $$ select get_my_client_id() is not null and exists (select 1 from public.commu_abonnements where suiveur = de and suivi = get_my_client_id()) $$;
revoke execute on function public.demande_recue(uuid) from public, anon;
grant execute on function public.demande_recue(uuid) to authenticated;
drop policy if exists posts_lecture on public.posts;
create policy posts_lecture on public.posts for select to authenticated using (public.est_membre() and public.peut_voir(client_id));
drop policy if exists post_likes_lecture on public.post_likes;
create policy post_likes_lecture on public.post_likes for select to authenticated using (public.est_membre() and public.peut_voir_post(post_id));
drop policy if exists post_likes_ajout on public.post_likes;
create policy post_likes_ajout on public.post_likes for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null and public.peut_voir_post(post_id));
drop policy if exists post_commentaires_lecture on public.post_commentaires;
create policy post_commentaires_lecture on public.post_commentaires for select to authenticated using (public.est_membre() and public.peut_voir_post(post_id));
drop policy if exists post_commentaires_ajout on public.post_commentaires;
create policy post_commentaires_ajout on public.post_commentaires for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null and nb_commentaires_jour(get_my_client_id()) < 200 and public.peut_voir_post(post_id));
create or replace function public.photo_publiee(p text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.posts where photos @> array[p] and public.peut_voir(client_id)) or exists (select 1 from public.communaute_profils where photo = p) $$;
grant update (statut) on public.commu_abonnements to authenticated;
drop policy if exists commu_abonnements_lecture on public.commu_abonnements;
create policy commu_abonnements_lecture on public.commu_abonnements for select to authenticated using (public.est_membre() and (statut = 'accepte' or (get_my_client_id() is not null and (suiveur = get_my_client_id() or suivi = get_my_client_id()))));
drop policy if exists commu_abonnements_ajout on public.commu_abonnements;
create policy commu_abonnements_ajout on public.commu_abonnements for insert to authenticated with check (suiveur = get_my_client_id() and get_my_client_id() is not null and (statut = 'attente' or not public.est_prive(suivi) or public.demande_recue(suivi)));
drop policy if exists commu_abonnements_modif on public.commu_abonnements;
create policy commu_abonnements_modif on public.commu_abonnements for update to authenticated using (get_my_client_id() is not null and suivi = get_my_client_id()) with check (suivi = get_my_client_id() and statut = 'accepte');
