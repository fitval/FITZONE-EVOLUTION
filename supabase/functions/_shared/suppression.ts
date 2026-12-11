// Suppression complète d'une fiche client, partagée par supprimer-client (dashboard) et purge-inactifs.
// Gardé (pièces comptables, 10 ans) : paiements et contrats, détachés de la fiche avec le nom dans client_nom.
// Effacé : photos du stockage « communaute », données liées, fiche (le reste part en cascade),
// compte de connexion (sauf si c'est aussi un compte coach).
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

// Tables liées à une fiche sans suppression en cascade : à vider avant la fiche.
const TABLES_LIEES = ["questionnaires", "plans", "programs", "seances", "plans_full", "roadmaps", "daily_logs", "train_logs", "bilans", "calendar_events"];

// Tous les fichiers d'un dossier du stockage, sous-dossiers compris.
async function fichiers(admin: SupabaseClient, bucket: string, dossier: string): Promise<string[]> {
  const out: string[] = [];
  const { data } = await admin.storage.from(bucket).list(dossier, { limit: 1000 });
  for (const f of data ?? []) {
    const chemin = dossier + "/" + f.name;
    if (f.id) out.push(chemin);
    else out.push(...(await fichiers(admin, bucket, chemin)));
  }
  return out;
}

// Renvoie null si tout est supprimé, sinon l'étape qui a échoué (rien n'est effacé après elle).
export async function supprimerFiche(admin: SupabaseClient, clientId: string): Promise<string | null> {
  const { data: c } = await admin.from("clients").select("id, user_id, first_name, last_name").eq("id", clientId).maybeSingle();
  if (!c) return "fiche introuvable";
  const nom = [c.first_name, c.last_name].filter(Boolean).join(" ").trim() || "Client supprimé";
  for (const t of ["payments", "client_contracts"]) {
    const { error } = await admin.from(t).update({ client_nom: nom }).eq("client_id", clientId);
    if (error) return "archivage " + t;
  }
  const ph = await fichiers(admin, "communaute", clientId);
  for (let i = 0; i < ph.length; i += 100) {
    const { error } = await admin.storage.from("communaute").remove(ph.slice(i, i + 100));
    if (error) return "photos";
  }
  for (const t of TABLES_LIEES) {
    const { error } = await admin.from(t).delete().eq("client_id", clientId);
    if (error) return "table " + t;
  }
  const { error } = await admin.from("clients").delete().eq("id", clientId);
  if (error) return "fiche";
  if (c.user_id) {
    const { data: coach } = await admin.from("coaches").select("id").eq("user_id", c.user_id).maybeSingle();
    if (!coach) {
      const { error: e2 } = await admin.auth.admin.deleteUser(String(c.user_id));
      if (e2) return "compte de connexion";
    }
  }
  return null;
}
