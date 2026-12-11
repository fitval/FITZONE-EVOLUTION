-- Fiche client : depuis l'app, un client ne modifie que son prénom, son nom et sa photo, et passe son statut de
-- « contrat à signer » à « questionnaire à remplir » (signature du contrat). Toute autre case (offre, coach, statut,
-- notes du coach…) se modifie par le coach, un admin ou les fonctions serveur.
-- Les écritures serveur (rôles qui contournent la RLS : clé secrète des fonctions Edge, SQL Editor) ne sont pas
-- concernées. Appliquée dans le SQL Editor le 11/12/2026 ; testée en session simulée (offre refusée 42501, prénom accepté). Une instruction par ligne.
-- Retour arrière : drop trigger if exists clients_proteger_fiche on public.clients;
create or replace function public.clients_proteger_fiche() returns trigger language plpgsql set search_path = public as $$ begin if exists (select 1 from pg_catalog.pg_roles r where r.rolname = current_user and r.rolbypassrls) then return new; end if; if auth.uid() is null or old.user_id is distinct from auth.uid() then return new; end if; if (to_jsonb(new) - array['first_name','last_name','photo','status']) is distinct from (to_jsonb(old) - array['first_name','last_name','photo','status']) then raise exception 'Cette information de la fiche ne se modifie pas depuis l''app' using errcode = '42501'; end if; if new.status is distinct from old.status and not (old.status = 'contract_pending' and new.status = 'questionnaire_pending') then raise exception 'Ce statut ne se modifie pas depuis l''app' using errcode = '42501'; end if; return new; end; $$;
drop trigger if exists clients_proteger_fiche on public.clients;
create trigger clients_proteger_fiche before update on public.clients for each row execute function public.clients_proteger_fiche();
