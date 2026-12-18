-- Active les relances automatiques : toutes les heures à la minute 7, appel de la fonction relances-auto (envois réels).
-- Pour arrêter : select cron.unschedule('relances-auto');
select cron.schedule('relances-auto', '7 * * * *', $$ select net.http_post(url := 'https://wsrykmutyhjxdnhnyexl.supabase.co/functions/v1/relances-auto', headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'relances_auto_cron')), body := '{"mode":"executer"}'::jsonb, timeout_milliseconds := 120000) $$);
