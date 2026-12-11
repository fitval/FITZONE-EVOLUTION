-- Communauté FITZONE (membres Light et clients coaching, décision du 11/12/2026) + photos de séance.
-- « Membre » = tout compte client ou coach connecté (get_my_client_id() ou get_my_coach_id() non nul) : jamais anon.
-- Photos : stockage privé « communaute », un dossier par client (<client_id>/…), images de 6 Mo au plus ;
-- lecture par les membres, écriture et suppression par le propriétaire du dossier.
-- train_logs.photos : chemins des photos d'une séance (visibles dans la communauté seulement si elle est publiée).
-- communaute_profils : pseudo et photo affichés aux autres membres (la fiche client, elle, reste privée).
-- posts / post_likes / post_commentaires : chacun écrit et supprime les siens ; le coach de l'auteur (et l'admin)
-- peut supprimer pour modérer. Plafonds : 20 publications et 200 commentaires par jour et par client.
-- Appliquée dans le SQL Editor le 11/12/2026 ; testée : 4 tables protégées · stockage privé · 3 règles photos (4 · 1 · 3).
-- Une instruction par ligne.
alter table public.train_logs add column if not exists photos text[] not null default '{}';
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('communaute', 'communaute', false, 6291456, array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create or replace function public.est_membre() returns boolean language sql stable security definer set search_path = public as $$ select get_my_client_id() is not null or get_my_coach_id() is not null $$;
revoke execute on function public.est_membre() from public, anon;
grant execute on function public.est_membre() to authenticated;
drop policy if exists communaute_photos_lecture on storage.objects;
create policy communaute_photos_lecture on storage.objects for select to authenticated using (bucket_id = 'communaute' and public.est_membre());
drop policy if exists communaute_photos_ajout on storage.objects;
create policy communaute_photos_ajout on storage.objects for insert to authenticated with check (bucket_id = 'communaute' and public.get_my_client_id() is not null and (storage.foldername(name))[1] = public.get_my_client_id()::text);
drop policy if exists communaute_photos_suppr on storage.objects;
create policy communaute_photos_suppr on storage.objects for delete to authenticated using (bucket_id = 'communaute' and public.get_my_client_id() is not null and (storage.foldername(name))[1] = public.get_my_client_id()::text);
create table if not exists public.communaute_profils (client_id uuid primary key references public.clients(id) on delete cascade, pseudo text not null check (length(trim(pseudo)) between 2 and 30), photo text check (photo is null or length(photo) < 300), bio text check (bio is null or length(bio) <= 160), created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index if not exists communaute_profils_pseudo_idx on public.communaute_profils (lower(trim(pseudo)));
alter table public.communaute_profils enable row level security;
revoke all on public.communaute_profils from anon, public;
grant select, insert, update on public.communaute_profils to authenticated;
drop policy if exists communaute_profils_lecture on public.communaute_profils;
create policy communaute_profils_lecture on public.communaute_profils for select to authenticated using (public.est_membre());
drop policy if exists communaute_profils_ajout on public.communaute_profils;
create policy communaute_profils_ajout on public.communaute_profils for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists communaute_profils_modif on public.communaute_profils;
create policy communaute_profils_modif on public.communaute_profils for update to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null) with check (client_id = get_my_client_id());
create table if not exists public.posts (id uuid primary key default gen_random_uuid(), client_id uuid not null references public.clients(id) on delete cascade, type text not null check (type in ('seance','repas')), train_log_id bigint references public.train_logs(id) on delete set null, titre text check (titre is null or length(titre) <= 80), texte text check (texte is null or length(texte) <= 1000), photos text[] not null default '{}' check (cardinality(photos) <= 6), donnees jsonb not null default '{}'::jsonb check (jsonb_typeof(donnees) = 'object' and pg_column_size(donnees) < 50000), created_at timestamptz not null default now());
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_client_idx on public.posts (client_id);
create table if not exists public.post_likes (post_id uuid not null references public.posts(id) on delete cascade, client_id uuid not null references public.clients(id) on delete cascade, created_at timestamptz not null default now(), primary key (post_id, client_id));
create table if not exists public.post_commentaires (id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts(id) on delete cascade, client_id uuid not null references public.clients(id) on delete cascade, texte text not null check (length(trim(texte)) between 1 and 500), created_at timestamptz not null default now());
create index if not exists post_commentaires_post_idx on public.post_commentaires (post_id, created_at);
create or replace function public.nb_posts_jour(p_client uuid) returns bigint language sql stable security definer set search_path = public as $$ select count(*) from public.posts where client_id = p_client and created_at > now() - interval '1 day' $$;
create or replace function public.nb_commentaires_jour(p_client uuid) returns bigint language sql stable security definer set search_path = public as $$ select count(*) from public.post_commentaires where client_id = p_client and created_at > now() - interval '1 day' $$;
create or replace function public.coach_de_client(p_client uuid) returns uuid language sql stable security definer set search_path = public as $$ select coach_id from public.clients where id = p_client $$;
revoke execute on function public.nb_posts_jour(uuid) from public, anon;
revoke execute on function public.nb_commentaires_jour(uuid) from public, anon;
revoke execute on function public.coach_de_client(uuid) from public, anon;
grant execute on function public.nb_posts_jour(uuid) to authenticated;
grant execute on function public.nb_commentaires_jour(uuid) to authenticated;
grant execute on function public.coach_de_client(uuid) to authenticated;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_commentaires enable row level security;
revoke all on public.posts from anon, public;
revoke all on public.post_likes from anon, public;
revoke all on public.post_commentaires from anon, public;
grant select, insert, update, delete on public.posts to authenticated;
grant select, insert, delete on public.post_likes to authenticated;
grant select, insert, delete on public.post_commentaires to authenticated;
drop policy if exists posts_lecture on public.posts;
create policy posts_lecture on public.posts for select to authenticated using (public.est_membre());
drop policy if exists posts_ajout on public.posts;
create policy posts_ajout on public.posts for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null and nb_posts_jour(get_my_client_id()) < 20 and (train_log_id is null or exists (select 1 from public.train_logs t where t.id = train_log_id and t.client_id = get_my_client_id())));
drop policy if exists posts_modif on public.posts;
create policy posts_modif on public.posts for update to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null) with check (client_id = get_my_client_id());
drop policy if exists posts_suppr on public.posts;
create policy posts_suppr on public.posts for delete to authenticated using ((client_id = get_my_client_id() and get_my_client_id() is not null) or is_admin() or (get_my_coach_id() is not null and coach_de_client(client_id) = get_my_coach_id()));
drop policy if exists post_likes_lecture on public.post_likes;
create policy post_likes_lecture on public.post_likes for select to authenticated using (public.est_membre());
drop policy if exists post_likes_ajout on public.post_likes;
create policy post_likes_ajout on public.post_likes for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists post_likes_suppr on public.post_likes;
create policy post_likes_suppr on public.post_likes for delete to authenticated using (client_id = get_my_client_id() and get_my_client_id() is not null);
drop policy if exists post_commentaires_lecture on public.post_commentaires;
create policy post_commentaires_lecture on public.post_commentaires for select to authenticated using (public.est_membre());
drop policy if exists post_commentaires_ajout on public.post_commentaires;
create policy post_commentaires_ajout on public.post_commentaires for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null and nb_commentaires_jour(get_my_client_id()) < 200);
drop policy if exists post_commentaires_suppr on public.post_commentaires;
create policy post_commentaires_suppr on public.post_commentaires for delete to authenticated using ((client_id = get_my_client_id() and get_my_client_id() is not null) or is_admin() or (get_my_coach_id() is not null and coach_de_client(client_id) = get_my_coach_id()));
