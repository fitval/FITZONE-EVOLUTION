-- Communauté : répondre à un commentaire (un seul niveau ; supprimer un commentaire supprime ses réponses)
-- La réponse doit viser un commentaire d'origine de la même publication. Une instruction par ligne.
alter table public.post_commentaires add column if not exists reponse_a uuid references public.post_commentaires(id) on delete cascade;
create index if not exists post_commentaires_reponse_idx on public.post_commentaires (reponse_a);
create or replace function public.reponse_valide(p_rep uuid, p_post uuid) returns boolean language sql stable security definer set search_path = public as $$ select p_rep is null or exists (select 1 from public.post_commentaires where id = p_rep and post_id = p_post and reponse_a is null) $$;
revoke execute on function public.reponse_valide(uuid, uuid) from public, anon;
grant execute on function public.reponse_valide(uuid, uuid) to authenticated;
drop policy if exists post_commentaires_ajout on public.post_commentaires;
create policy post_commentaires_ajout on public.post_commentaires for insert to authenticated with check (client_id = get_my_client_id() and get_my_client_id() is not null and nb_commentaires_jour(get_my_client_id()) < 200 and public.peut_voir_post(post_id) and public.reponse_valide(reponse_a, post_id));
