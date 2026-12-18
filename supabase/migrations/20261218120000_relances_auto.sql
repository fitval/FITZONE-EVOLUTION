-- Relances automatiques dans le tchat (18/12/2026)
-- 1. relances_reglages : interrupteurs par cliente (absence de ligne = tout activé). Coach seulement.
-- 2. relances_journal : trace de chaque relance / rappel envoyé (ou rappel évité car la cliente a prévenu).
--    Écrit uniquement par la fonction relances-auto (clé secrète) ; le coach le lit.
-- 3. ai_recaps : deux textes en plus (résumé des échanges de la semaine, récap du profil).
-- 4. Secret du coffre pour la tâche planifiée ; la planification elle-même est dans 20261218121000 (activée après l'aperçu).
-- Les modèles de messages sont dans coach_data (clé relances_modeles), table fermée aux clientes.

create table if not exists public.relances_reglages (client_id uuid primary key references public.clients(id) on delete cascade, coach_id uuid not null, relance boolean not null default true, rappel_bilan boolean not null default true, updated_at timestamptz not null default now());
alter table public.relances_reglages enable row level security;
create policy relances_reglages_coach on public.relances_reglages for all to authenticated using ((coach_id = public.get_my_coach_id() and exists (select 1 from public.clients c where c.id = client_id and c.coach_id = public.get_my_coach_id())) or public.is_admin()) with check ((coach_id = public.get_my_coach_id() and exists (select 1 from public.clients c where c.id = client_id and c.coach_id = public.get_my_coach_id())) or public.is_admin());

create table if not exists public.relances_journal (id bigint generated always as identity primary key, client_id uuid not null references public.clients(id) on delete cascade, coach_id uuid not null, type text not null check (type in ('relance', 'bilan', 'bilan_excuse')), message_id uuid references public.messages(id) on delete set null, modele integer, created_at timestamptz not null default now());
create index if not exists relances_journal_client_idx on public.relances_journal (client_id, created_at desc);
alter table public.relances_journal enable row level security;
create policy relances_journal_coach_lecture on public.relances_journal for select to authenticated using (coach_id = public.get_my_coach_id() or public.is_admin());

alter table public.ai_recaps add column if not exists echanges text;
alter table public.ai_recaps add column if not exists profil text;

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'relances_auto_cron') where not exists (select 1 from vault.secrets where name = 'relances_auto_cron');
create or replace function public.relances_cron_ok(s text) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from vault.decrypted_secrets where name = 'relances_auto_cron' and decrypted_secret = s) $$;
revoke all on function public.relances_cron_ok(text) from public, anon, authenticated;
grant execute on function public.relances_cron_ok(text) to service_role;
