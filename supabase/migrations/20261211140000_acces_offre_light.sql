-- FITZONE Light : ce qu'un compte d'offre 'light' voit, décidé le 11/12/2026.
-- Réservé à l'offre 'coaching' : tchat (messages), modules de formation, recettes du coach (repas),
-- récompenses (coach_rewards, reward_requests), bilans hebdo (envoi et modification).
-- Aliments : un ajout fait par un compte 'light' n'est visible que de lui-même (et du coach) tant que le coach
-- ne l'a pas vérifié ; les ajouts des clients 'coaching' restent partagés entre clients 'coaching'.
-- Inchangé pour 'light' : ses propres journaux (repas, eau, sel, séances, rapport du jour et pesées, habitudes),
-- ses recettes (client_recipes), la banque d'exercices, points et badges, notifications.
-- Aucun effet sur les clients actuels : tous sont en 'coaching'. Appliquée dans le SQL Editor le 11/12/2026 ; testée en session
-- simulée : client coaching identique avant/après (0 · 5 · 140 · 6 · 366) ; même client simulé en light → 0 · 0 · 0 · 0 · 320.
-- Une instruction par ligne.
create or replace function public.get_my_offre() returns text language sql stable security definer set search_path = public as $$ select offre from public.clients where user_id = auth.uid() limit 1 $$;
create or replace function public.offre_du_client(p_client uuid) returns text language sql stable security definer set search_path = public as $$ select offre from public.clients where id = p_client $$;
revoke execute on function public.get_my_offre() from public, anon;
revoke execute on function public.offre_du_client(uuid) from public, anon;
grant execute on function public.get_my_offre() to authenticated;
grant execute on function public.offre_du_client(uuid) to authenticated;
alter policy client_insert_own_messages on public.messages with check ((client_id = get_my_client_id()) and (sender = 'client') and (read_by_client = true) and (read_by_coach = false) and (coach_id = (select clients.coach_id from clients where clients.id = get_my_client_id())) and (get_my_offre() = 'coaching'));
alter policy client_read_own_messages on public.messages using ((client_id = get_my_client_id()) and (get_my_offre() = 'coaching'));
alter policy client_update_read_flag on public.messages using ((client_id = get_my_client_id()) and (get_my_offre() = 'coaching')) with check ((client_id = get_my_client_id()) and (get_my_offre() = 'coaching'));
alter policy auth_modules_client on public.modules using ((coach_id = (select clients.coach_id from clients where clients.id = get_my_client_id())) and (get_my_client_id() is not null) and (get_my_offre() = 'coaching'));
alter policy auth_repas_client on public.repas using ((coach_id = (select clients.coach_id from clients where clients.id = get_my_client_id())) and (get_my_client_id() is not null) and (get_my_offre() = 'coaching'));
alter policy client_read_coach_rewards on public.coach_rewards using ((coach_id in (select clients.coach_id from clients where clients.user_id = auth.uid())) and (get_my_offre() = 'coaching'));
alter policy client_insert_own_reward_requests on public.reward_requests with check ((client_id in (select clients.id from clients where clients.user_id = auth.uid())) and (get_my_offre() = 'coaching'));
alter policy auth_bilans_client_insert on public.bilans with check ((client_id = get_my_client_id()) and (get_my_client_id() is not null) and (get_my_offre() = 'coaching'));
alter policy auth_bilans_client_update on public.bilans using ((client_id = get_my_client_id()) and (get_my_client_id() is not null) and (get_my_offre() = 'coaching')) with check ((client_id = get_my_client_id()) and (get_my_client_id() is not null) and (get_my_offre() = 'coaching'));
alter policy auth_aliments_client on public.aliments using ((coach_id = (select clients.coach_id from clients where clients.id = get_my_client_id())) and (get_my_client_id() is not null) and ((added_by_client is null) or (coalesce(verified, false) = true) or (added_by_client = get_my_client_id()) or ((get_my_offre() = 'coaching') and (offre_du_client(added_by_client) = 'coaching'))));
