// Comptes inactifs — politique de confidentialité : suppression 1 an après la dernière activité constatée.
// Appelant : un administrateur (dashboard), vérifié par exigerCoach({ adminSeulement: true }).
// Corps : { mode: "apercu" | "executer" }  — "apercu" (par défaut) ne change rien et renvoie des nombres.
//
// FITZONE Light (automatique) :
//   - 335 jours sans activité, pas encore prévenu  → email de rappel « connecte-toi pour garder ton compte »
//   - 365 jours sans activité ET rappel envoyé depuis 28 jours ou plus → suppression complète :
//     photos du stockage « communaute », données liées, fiche, compte de connexion.
//   Une fiche qui a des paiements ou des contrats n'est jamais supprimée ici.
// Coaching : jamais supprimé automatiquement (paiements et contrats à conserver 10 ans) ; seulement compté.
// La réponse ne contient que des nombres, jamais de nom ni d'adresse.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin, exigerCoach, Refus, reponseRefus } from "../_shared/securite.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SENDER = "Fitzone Evolution <noreply@fitzone-evolution.cloud>";
const LOGIN = "https://fitval.github.io/FITZONE-EVOLUTION/fitzone_deploy/client-login.html";
const JOUR = 24 * 3600 * 1000;
const MAX_RAPPELS = 50;
const MAX_SUPPRESSIONS = 20;
// Tables liées à une fiche sans suppression en cascade : à vider avant la fiche.
const TABLES_LIEES = ["questionnaires", "plans", "programs", "seances", "plans_full", "roadmaps", "daily_logs", "train_logs", "bilans", "calendar_events"];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...cors, "Content-Type": "application/json" } });
const avant = (jours: number) => new Date(Date.now() - jours * JOUR).toISOString();
type Admin = ReturnType<typeof clientAdmin>;

// Tous les fichiers d'un dossier du stockage, sous-dossiers compris.
async function fichiers(admin: Admin, bucket: string, dossier: string): Promise<string[]> {
  const out: string[] = [];
  const { data } = await admin.storage.from(bucket).list(dossier, { limit: 1000 });
  for (const f of data ?? []) {
    const chemin = dossier + "/" + f.name;
    if (f.id) out.push(chemin);
    else out.push(...(await fichiers(admin, bucket, chemin)));
  }
  return out;
}

async function rappel(email: string, prenom: string): Promise<boolean> {
  if (!RESEND_API_KEY) return false;
  const html = `<p>Bonjour ${prenom.replace(/[<>&"]/g, "")},</p>
<p>Tu ne t'es pas connecté(e) à FITZONE depuis près d'un an. Comme annoncé dans notre politique de confidentialité,
ton compte FITZONE Light et toutes ses données seront <b>supprimés dans 30 jours</b>.</p>
<p>Pour le garder, il suffit de te connecter une fois : <a href="${LOGIN}">ouvrir FITZONE</a>.</p>
<p>Si tu ne fais rien, la suppression est définitive.</p><p>L'équipe FITZONE EVOLUTION</p>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: SENDER, to: email, subject: "Ton compte FITZONE sera supprimé dans 30 jours", html }),
  });
  return r.ok;
}

async function supprimer(admin: Admin, c: { id: string; user_id: string | null }): Promise<string | null> {
  const [{ count: nbPay }, { count: nbCt }] = await Promise.all([
    admin.from("payments").select("client_id", { count: "exact", head: true }).eq("client_id", c.id),
    admin.from("client_contracts").select("client_id", { count: "exact", head: true }).eq("client_id", c.id),
  ]);
  if ((nbPay ?? 0) > 0 || (nbCt ?? 0) > 0) return "paiements ou contrats";
  const ph = await fichiers(admin, "communaute", c.id);
  for (let i = 0; i < ph.length; i += 100) {
    const { error } = await admin.storage.from("communaute").remove(ph.slice(i, i + 100));
    if (error) return "photos";
  }
  for (const t of TABLES_LIEES) {
    const { error } = await admin.from(t).delete().eq("client_id", c.id);
    if (error) return "table " + t;
  }
  const { error } = await admin.from("clients").delete().eq("id", c.id);
  if (error) return "fiche";
  if (c.user_id) {
    const { data: coach } = await admin.from("coaches").select("id").eq("user_id", c.user_id).maybeSingle();
    if (!coach) await admin.auth.admin.deleteUser(c.user_id);
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  const admin = clientAdmin();
  try {
    await exigerCoach(req, admin, { adminSeulement: true });
    const corps = await req.json().catch(() => ({}));
    const executer = corps?.mode === "executer";

    const [aPrevenir, aSupprimer, attente, coaching] = await Promise.all([
      admin.from("clients").select("id, user_id, first_name").eq("offre", "light").lt("derniere_activite", avant(335)).is("rappel_inactivite_at", null).limit(MAX_RAPPELS),
      admin.from("clients").select("id, user_id").eq("offre", "light").lt("derniere_activite", avant(365)).lt("rappel_inactivite_at", avant(28)).limit(MAX_SUPPRESSIONS),
      admin.from("clients").select("id", { count: "exact", head: true }).eq("offre", "light").not("rappel_inactivite_at", "is", null),
      admin.from("clients").select("id", { count: "exact", head: true }).neq("offre", "light").lt("derniere_activite", avant(365)),
    ]);
    const res = {
      mode: executer ? "executer" : "apercu",
      light_a_prevenir: (aPrevenir.data ?? []).length,
      light_a_supprimer: (aSupprimer.data ?? []).length,
      light_deja_prevenus: attente.count ?? 0,
      coaching_inactifs_a_traiter: coaching.count ?? 0,
      rappels_envoyes: 0,
      supprimes: 0,
      echecs: [] as string[],
    };
    if (!executer) return json(res);

    for (const c of aPrevenir.data ?? []) {
      if (!c.user_id) continue;
      const { data: u } = await admin.auth.admin.getUserById(String(c.user_id));
      const email = u?.user?.email;
      if (!email) continue;
      if (await rappel(email, String(c.first_name ?? ""))) {
        await admin.from("clients").update({ rappel_inactivite_at: new Date().toISOString() }).eq("id", c.id);
        res.rappels_envoyes++;
      } else res.echecs.push("rappel non envoyé");
    }
    for (const c of aSupprimer.data ?? []) {
      const e = await supprimer(admin, { id: String(c.id), user_id: c.user_id ? String(c.user_id) : null });
      if (e) res.echecs.push("suppression bloquée : " + e);
      else res.supprimes++;
    }
    return json(res);
  } catch (e) {
    if (e instanceof Refus) return reponseRefus(e);
    console.error("[purge-inactifs]", e);
    return json({ error: "Erreur interne" }, 500);
  }
});
