// Suppression définitive d'une fiche client depuis le dashboard (bouton « Supprimer le client »).
// Appelant : super administrateur uniquement (comme le bouton), vérifié ici.
// Corps : { client_id }. Paiements et contrats sont conservés (voir _shared/suppression.ts).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin, exigerCoach, Refus, reponseRefus } from "../_shared/securite.ts";
import { supprimerFiche } from "../_shared/suppression.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  const admin = clientAdmin();
  try {
    const moi = await exigerCoach(req, admin, { adminSeulement: true });
    if (moi.role !== "super_admin") throw new Refus(403, "Réservé au super administrateur");
    const corps = await req.json().catch(() => ({}));
    const id = String(corps?.client_id ?? "");
    if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "Identifiant invalide" }, 400);
    const echec = await supprimerFiche(admin, id);
    if (echec) return json({ error: "Suppression interrompue à l'étape : " + echec }, 500);
    return json({ ok: true });
  } catch (e) {
    if (e instanceof Refus) return reponseRefus(e);
    console.error("[supprimer-client]", e);
    return json({ error: "Erreur interne" }, 500);
  }
});
