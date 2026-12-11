-- Communauté : modération, suppression immédiate, signalements, abonnements entre membres, préférences de notifications.
-- Suppression : une publication supprimée part tout de suite (likes, commentaires et signalements en cascade) ;
-- ses photos sont effacées du stockage par l'app au même moment. Le coach de l'auteur et l'admin peuvent
-- effacer ces photos pour modérer.
-- commu_abonnements : « suivre » un membre (notification quand il publie, si le membre suivi le permet par ses préférences).
-- notif_prefs : ce que chaque membre accepte de recevoir ; lu par la fonction push (clé secrète).
-- Photos : un membre ne lit que ses propres photos et celles qui sont publiées (publication ou photo de profil) ;
-- le coach de l'auteur et l'admin lisent celles de leurs clients pour modérer.
-- Une instruction par ligne.
create or replace function public.coach_du_dossier(p text) returns uuid language sql stable security definer set search_path = public as $$ select coach_id from public.clients where p ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and id = p::uuid $$;
revoke execute on function public.coach_du_dossier(text) from public, anon;
grant execute on function public.coach_du_dossier(text) to authenticated;
drop policy if exists communaute_photos_moderation on storage.objects;
create policy communaute_photos_moderation on storage.objects for delete to authenticated using (bucket_id = 'communaute' and (public.is_admin() or (public.get_my_coach_id() is not null and public.coach_du_dossier((storage.foldername(name))[1]) = public.get_my_coach_id())));
create or replace function public.retirer_photos_seance(p_log bigint) returns void language sql security definer set search_path = public as $$ update public.train_logs set photos = '{}' where id = p_log and get_my_client_id() is not null and client_id = get_my_client_id() $$;
revoke execute on function public.retirer_photos_seance(bigint) from public, anon;
grant execute on function public.retirer_photos_seance(bigint) to authenticated;
grant delete on public.communaute_profils to authenticated;
drop policy if exists communaute_profils_suppr on public.communaute_profils;
create policy communaute_profils_suppr on public.communaute_profils for delete to authenticated using ((client_id = get_my_client_id() and get_my_client_id() is not null) or is_admin());
create table if not exists public.signalements (id uuid primary key default gen_random_uuid(), client_id uuid not null references public.clients(id) on delete cascade, auteur_id uuid not null references public.clients(id) on delete cascade, post_id uuid references public.posts(id) on delete cascade, commentaire_id uuid references public.post_commentaires(id) on delete cascade, motif text check (motif is null or length(motif) <= 300), created_at timestamptz not null default now(), check (num_nonnulls(post_id, commentaire_id) = 1));
create unique index if not exists signalements_unique_idx on public.signalements (client_id, coalesce(post_id, commentaire_id));
alter table public.signalements enable row level security;
revoke all on public.signalements from anon, public;
grant select, insert, delete on public.signalements to authenticated;
drop policy if exists signalements_ajout on public.signalements;
create policy signalements_ajout on public.signalements for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null and ((post_id is not null and exists (select 1 from public.posts p where p.id = post_id and p.client_id = auteur_id)) or (commentaire_id is not null and exists (select 1 from public.post_commentaires c where c.id = commentaire_id and c.client_id = auteur_id))));
drop policy if exists signalements_lecture on public.signalements;
create policy signalements_lecture on public.signalements for select to authenticated using (is_admin() or (get_my_coach_id() is not null and coach_de_client(auteur_id) = get_my_coach_id()));
drop policy if exists signalements_suppr on public.signalements;
create policy signalements_suppr on public.signalements for delete to authenticated using (is_admin() or (get_my_coach_id() is not null and coach_de_client(auteur_id) = get_my_coach_id()));
create table if not exists public.commu_abonnements (suiveur uuid not null references public.clients(id) on delete cascade, suivi uuid not null references public.clients(id) on delete cascade, created_at timestamptz not null default now(), primary key (suiveur, suivi), check (suiveur <> suivi));
create index if not exists commu_abonnements_suivi_idx on public.commu_abonnements (suivi);
alter table public.commu_abonnements enable row level security;
revoke all on public.commu_abonnements from anon, public;
grant select, insert, delete on public.commu_abonnements to authenticated;
drop policy if exists commu_abonnements_lecture on public.commu_abonnements;
create policy commu_abonnements_lecture on public.commu_abonnements for select to authenticated using (public.est_membre());
drop policy if exists commu_abonnements_ajout on public.commu_abonnements;
create policy commu_abonnements_ajout on public.commu_abonnements for insert to authenticated with check (suiveur = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists commu_abonnements_suppr on public.commu_abonnements;
create policy commu_abonnements_suppr on public.commu_abonnements for delete to authenticated using (get_my_client_id() is not null and (suiveur = get_my_client_id() or suivi = get_my_client_id()));
create table if not exists public.notif_prefs (client_id uuid primary key references public.clients(id) on delete cascade, coach boolean not null default true, abonnements boolean not null default true, commentaires boolean not null default true, jaime boolean not null default true, abonnes boolean not null default true, updated_at timestamptz not null default now());
alter table public.notif_prefs enable row level security;
revoke all on public.notif_prefs from anon, public;
grant select, insert, update on public.notif_prefs to authenticated;
drop policy if exists notif_prefs_lecture on public.notif_prefs;
create policy notif_prefs_lecture on public.notif_prefs for select to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists notif_prefs_ajout on public.notif_prefs;
create policy notif_prefs_ajout on public.notif_prefs for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists notif_prefs_modif on public.notif_prefs;
create policy notif_prefs_modif on public.notif_prefs for update to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null) with check (client_id = get_my_client_id());
create index if not exists posts_photos_idx on public.posts using gin (photos);
create or replace function public.photo_publiee(p text) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.posts where photos @> array[p]) or exists (select 1 from public.communaute_profils where photo = p) $$;
revoke execute on function public.photo_publiee(text) from public, anon;
grant execute on function public.photo_publiee(text) to authenticated;
drop policy if exists communaute_photos_lecture on storage.objects;
create policy communaute_photos_lecture on storage.objects for select to authenticated using (bucket_id = 'communaute' and public.est_membre() and ((public.get_my_client_id() is not null and (storage.foldername(name))[1] = public.get_my_client_id()::text) or public.photo_publiee(name) or public.is_admin() or (public.get_my_coach_id() is not null and public.coach_du_dossier((storage.foldername(name))[1]) = public.get_my_coach_id())));
