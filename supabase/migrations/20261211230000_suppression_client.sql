-- Supprimer une fiche client ne doit plus effacer ses paiements ni ses contrats (pièces comptables, 10 ans).
-- Les liens passent en ON DELETE SET NULL ; client_nom garde le nom (rempli par la fonction supprimer-client
-- juste avant la suppression). Les contrats signés gardent aussi signer_name / signer_email.
-- Une instruction par ligne.
alter table public.payments add column if not exists client_nom text;
alter table public.client_contracts add column if not exists client_nom text;
alter table public.client_contracts alter column client_id drop not null;
alter table public.payments drop constraint if exists payments_client_id_fkey;
alter table public.payments add constraint payments_client_id_fkey foreign key (client_id) references public.clients(id) on delete set null;
alter table public.client_contracts drop constraint if exists client_contracts_client_id_fkey;
alter table public.client_contracts add constraint client_contracts_client_id_fkey foreign key (client_id) references public.clients(id) on delete set null;
