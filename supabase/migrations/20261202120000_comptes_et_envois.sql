-- 02/12/2026 — Création des fiches coach et envois d'emails publics.
-- Une instruction par ligne (à coller telle quelle dans l'éditeur SQL de Supabase).

-- 1. Les fiches coach se créent uniquement par la fonction create-coach-account (clé secrète).
drop policy if exists auth_coaches_insert on public.coaches;

-- 2. Journal des emails envoyés sans session coach (« mot de passe oublié »), pour limiter leur fréquence.
create table if not exists public.email_envois_publics (id bigserial primary key, email text not null, created_at timestamptz not null default now());
create index if not exists email_envois_publics_email_date on public.email_envois_publics (email, created_at desc);
alter table public.email_envois_publics enable row level security;
revoke all on table public.email_envois_publics from anon, authenticated;
