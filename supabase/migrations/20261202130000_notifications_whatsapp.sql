-- 02/12/2026 — Notifications sur téléphone et ordinateur (web push) + numéro WhatsApp du coach.
-- Une instruction par ligne (à coller telle quelle dans l'éditeur SQL de Supabase).

-- 1. Abonnements aux notifications : un par appareil. Lus et écrits uniquement par la fonction push (clé secrète).
create table if not exists public.push_abonnements (id bigserial primary key, user_id uuid not null references auth.users(id) on delete cascade, role text not null check (role in ('client','coach')), endpoint text not null unique, p256dh text not null, auth text not null, created_at timestamptz not null default now(), dernier_envoi timestamptz);
create index if not exists push_abonnements_user on public.push_abonnements (user_id);
alter table public.push_abonnements enable row level security;
revoke all on table public.push_abonnements from anon, authenticated;

-- 2. Numéro WhatsApp du coach (bouton « Envoyer une photo ou une vidéo » de l'app cliente).
alter table public.settings add column if not exists whatsapp text;
