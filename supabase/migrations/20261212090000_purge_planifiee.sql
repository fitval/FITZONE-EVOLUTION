-- Comptes inactifs : la fonction purge-inactifs tourne seule le 1er et le 15 de chaque mois à 4 h (UTC).
-- La tâche s'authentifie par un secret tiré au hasard dans la base (coffre « vault ») : il n'est écrit nulle part
-- ailleurs, et seule la clé secrète des fonctions (rôle service_role) peut le vérifier.
-- Une instruction par ligne.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'purge_inactifs_cron') where not exists (select 1 from vault.secrets where name = 'purge_inactifs_cron');
create or replace function public.purge_cron_ok(s text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from vault.decrypted_secrets where name = 'purge_inactifs_cron' and decrypted_secret = s) $$;
revoke all on function public.purge_cron_ok(text) from public, anon, authenticated;
grant execute on function public.purge_cron_ok(text) to service_role;
select cron.schedule('purge-inactifs', '0 4 1,15 * *', $$ select net.http_post(url := 'https://wsrykmutyhjxdnhnyexl.supabase.co/functions/v1/purge-inactifs', headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'purge_inactifs_cron')), body := '{"mode":"executer"}'::jsonb, timeout_milliseconds := 60000) $$);
