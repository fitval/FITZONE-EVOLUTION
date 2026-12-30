import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin, exigerCompte, Refus, reponseRefus } from "../_shared/securite.ts";

// Apple Santé → suivi quotidien, via un raccourci iPhone (l'app web n'a pas accès à HealthKit).
// Deux appelants (déployée en --no-verify-jwt, chacun vérifié ici) :
//   - la cliente connectée (app) : { action: "creer" } → nouvelle clé (affichée une seule fois), { action: "supprimer" }
//   - le raccourci : en-tête « Authorization: Bearer fzs_… » + { pas?, poids?, sommeil?, date? }
// La clé fzs_<prefix>_<secret> n'est gardée que sous forme d'empreinte SHA-256 (table sante_cles).
// Écriture dans daily_logs avec les clés du rapport : « Pas » (garde la plus grande valeur du jour),
// « Poids » et « Sommeil (h) » (seulement si la cliente ne les a pas déjà notés : sa saisie gagne).

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

const FORMAT = /^fzs_([0-9a-f]{12})_([A-Za-z0-9_-]{43})$/;
const LIMITE_PAR_MINUTE = 20;

async function empreinte(cle: string): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(cle));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}
function egal(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
function nouvelleCle(): { cle: string; prefix: string } {
  const prefix = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join("");
  const secret = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return { cle: `fzs_${prefix}_${secret}`, prefix };
}

// Nombre envoyé par Raccourcis : 72.4, « 8 432 », « 72,4 kg », [8432], {"value": 8432}… → nombre, ou null si absent / hors bornes
function nombre(v: unknown, min: number, max: number): number | null {
  if (Array.isArray(v)) v = v.length ? v[0] : null;
  if (v && typeof v === "object") { const o = v as Record<string, unknown>; v = o.value ?? o.valeur ?? o.quantity ?? null; }
  if (v === null || v === undefined || v === "") return null;
  const m = typeof v === "number" ? null : /-?\d+(?:[.,]\d+)?/.exec(String(v).replace(/[\s\u00a0\u202f](?=\d{3}\b)/g, ""));
  const n = typeof v === "number" ? v : m ? parseFloat(m[0].replace(",", ".")) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
// Corps JSON ou formulaire, noms de champs sans tenir compte des majuscules ni des accents
async function lireCorps(req: Request): Promise<Record<string, unknown>> {
  const brut = await req.text().catch(() => "");
  let o: Record<string, unknown> = {};
  try { const j = JSON.parse(brut); if (j && typeof j === "object" && !Array.isArray(j)) o = j; }
  catch { new URLSearchParams(brut).forEach((v, k) => { o[k] = v; }); }
  const norm: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) norm[k.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()] = v;
  return norm;
}
const typeDe = (v: unknown) => Array.isArray(v) ? "liste" : v === null ? "vide" : typeof v === "number" ? "nombre" : typeof v === "string" ? (v.trim() ? "texte" : "vide") : typeof v;
function jourParis(d = new Date()): string {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

// deno-lint-ignore no-explicit-any
async function importer(admin: any, req: Request, cleLue: string, prefix: string) {
  const { data: ligne } = await admin.from("sante_cles").select("id, client_id, key_hash").eq("prefix", prefix).maybeSingle();
  const ok = egal(await empreinte(cleLue), ligne?.key_hash ?? "0".repeat(64));
  if (!ligne || !ok) return json({ error: "Clé invalide : recrée-la dans l'app (Profil → Apple Santé)" }, 401);
  const { data: n } = await admin.rpc("sante_cle_use", { p_id: ligne.id });
  if (typeof n === "number" && n > LIMITE_PAR_MINUTE) return json({ error: "Trop d'envois, réessaie dans une minute" }, 429);

  const { data: c } = await admin.from("clients").select("id, coach_id, status").eq("id", ligne.client_id).maybeSingle();
  if (!c || c.status !== "active") return json({ error: "Compte non actif" }, 403);

  const corps = await lireCorps(req);
  const aujourdhui = jourParis(), hier = jourParis(new Date(Date.now() - 864e5));
  const date = typeof corps?.date === "string" && [aujourdhui, hier].includes(corps.date.trim()) ? corps.date.trim() : aujourdhui;
  const pas = nombre(corps?.pas, 0, 150000), poids = nombre(corps?.poids, 25, 350), sommeil = nombre(corps?.sommeil, 0, 16);
  if (pas === null && poids === null && sommeil === null) {
    // Aide au réglage du raccourci : seulement les NOMS des champs reçus et leur forme, jamais leurs valeurs
    const recus = Object.entries(corps).map(([k, v]) => `${k} (${typeDe(v)})`).join(", ") || "aucun";
    return json({ error: "Aucune donnée exploitable (pas ou poids). Champs reçus : " + recus }, 400);
  }

  // Même règle que l'app : plusieurs lignes possibles pour un jour → on fusionne et on écrit dans la plus récente
  const { data: lignes, error: e1 } = await admin.from("daily_logs").select("id, data").eq("client_id", c.id).eq("date", date).order("id", { ascending: false });
  if (e1) throw new Error(e1.message);
  const cur: Record<string, unknown> = Object.assign({}, ...(lignes ?? []).slice().reverse().map((l: { data: unknown }) => l.data || {}));
  const vide = (k: string) => cur[k] === undefined || cur[k] === null || String(cur[k]).trim() === "";
  const maj: Record<string, unknown> = {}, faits: string[] = [];
  if (pas !== null && (vide("Pas") || Math.round(pas) > (parseFloat(String(cur["Pas"])) || 0))) { maj["Pas"] = Math.round(pas); faits.push("pas"); }
  if (poids !== null && vide("Poids")) { maj["Poids"] = Math.round(poids * 10) / 10; faits.push("poids"); }
  if (sommeil !== null && vide("Sommeil (h)")) { maj["Sommeil (h)"] = Math.round(sommeil * 4) / 4; faits.push("sommeil"); }
  if (!faits.length) return json({ ok: true, message: "Déjà à jour" });
  const data = { ...cur, ...maj };
  const r = lignes?.length
    ? await admin.from("daily_logs").update({ data }).eq("id", lignes[0].id)
    : await admin.from("daily_logs").insert({ coach_id: c.coach_id, client_id: c.id, date, data });
  if (r.error) throw new Error(r.error.message);
  return json({ ok: true, message: "Enregistré : " + faits.join(", ") });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  const admin = clientAdmin();
  try {
    const m = /^Bearer\s+(fzs_\S+)$/i.exec((req.headers.get("Authorization") ?? "").trim());
    if (m) {
      const f = FORMAT.exec(m[1]);
      if (!f) return json({ error: "Clé invalide : recrée-la dans l'app (Profil → Apple Santé)" }, 401);
      return await importer(admin, req, m[1], f[1]);
    }
    // Cliente connectée : gérer sa clé
    const moi = await exigerCompte(req, admin);
    if (!moi.clientId) throw new Refus(403, "Réservé aux clientes");
    const corps = await req.json().catch(() => ({}));
    if (corps?.action === "supprimer") {
      await admin.from("sante_cles").delete().eq("client_id", moi.clientId);
      return json({ ok: true });
    }
    if (corps?.action === "creer") {
      const { cle, prefix } = nouvelleCle();
      await admin.from("sante_cles").delete().eq("client_id", moi.clientId);   // une seule clé : l'ancienne cesse de marcher
      const { error } = await admin.from("sante_cles").insert({ client_id: moi.clientId, prefix, key_hash: await empreinte(cle) });
      if (error) throw new Error(error.message);
      return json({ cle });
    }
    return json({ error: "Action inconnue" }, 400);
  } catch (e) {
    if (e instanceof Refus) return reponseRefus(e);
    console.error("[sante-import]", e instanceof Error ? e.message : e);
    return json({ error: "Erreur, réessaie plus tard" }, 500);
  }
});
