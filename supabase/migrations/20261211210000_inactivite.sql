-- Comptes inactifs (politique de confidentialité : suppression 1 an après la dernière activité constatée).
-- derniere_activite : mise à jour par l'app à l'ouverture (au plus une fois par heure), via noter_activite().
-- Les fiches existantes partent de la date de cette migration : aucune ne peut être supprimée avant un an.
-- rappel_inactivite_at : date de l'email « ton compte va être supprimé » ; effacée dès que la personne revient.
-- La suppression elle-même est faite par la fonction purge-inactifs (FITZONE Light uniquement).
-- Une instruction par ligne.
alter table public.clients add column if not exists derniere_activite timestamptz not null default now();
alter table public.clients add column if not exists rappel_inactivite_at timestamptz;
create index if not exists clients_derniere_activite_idx on public.clients (derniere_activite);
create or replace function public.noter_activite() returns void language sql security definer set search_path = public as $$ update public.clients set derniere_activite = now(), rappel_inactivite_at = null where get_my_client_id() is not null and id = get_my_client_id() and (derniere_activite < now() - interval '1 hour' or rappel_inactivite_at is not null) $$;
revoke execute on function public.noter_activite() from public, anon;
grant execute on function public.noter_activite() to authenticated;
