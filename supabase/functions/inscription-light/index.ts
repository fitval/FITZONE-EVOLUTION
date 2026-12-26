// Inscription libre à FITZONE Light (page inscription.html).
// Exception voulue à « toute fonction vérifie son appelant » (décision du 11/12/2026) : l'appelant n'a pas encore
// de compte. Elle est protégée autrement :
//   - anti-robot Cloudflare Turnstile, vérifié ici (secret TURNSTILE_SECRET_KEY) ;
//   - 18 ans et plus (date de naissance) ;
//   - une seule inscription par adresse : un compte existant n'est jamais modifié ;
//   - au plus LIMITE_PAR_HEURE inscriptions Light par heure, toutes adresses confondues ;
//   - réponse identique que l'adresse soit nouvelle ou déjà connue (on ne révèle pas qui a un compte).
// Le compte n'est utilisable qu'après le lien reçu par email (création du mot de passe) : l'adresse est prouvée.
// La fiche créée est en offre 'light', rattachée au coach FITZONE (secret LIGHT_COACH_ID).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin } from "../_shared/securite.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const TURNSTILE_SECRET_KEY = Deno.env.get("TURNSTILE_SECRET_KEY");
const LIGHT_COACH_ID = Deno.env.get("LIGHT_COACH_ID");
const SENDER = "Fitzone Evolution <noreply@fitzone-evolution.cloud>";
const CLIENT_LOGIN_BASE = "https://fitval.github.io/FITZONE-EVOLUTION/fitzone_deploy/client-login.html";
const LIMITE_PAR_HEURE = 60;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...cors, "Content-Type": "application/json" } });
// Même réponse que l'adresse soit nouvelle ou déjà inscrite.
const REPONSE_OK = { ok: true, message: "Si cette adresse n'a pas encore de compte, un email vient de t'être envoyé pour créer ton mot de passe." };

function age(naissance: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(naissance);
  if (!m) return null;
  const [a, mo, j] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(a, mo - 1, j));
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== j) return null;
  const now = new Date();
  let ans = now.getUTCFullYear() - a;
  if (now.getUTCMonth() < mo - 1 || (now.getUTCMonth() === mo - 1 && now.getUTCDate() < j)) ans--;
  return ans;
}

async function turnstileOk(jeton: string, ip: string | null): Promise<boolean> {
  if (!TURNSTILE_SECRET_KEY || !jeton) return false;
  const corps = new FormData();
  corps.append("secret", TURNSTILE_SECRET_KEY);
  corps.append("response", jeton);
  if (ip) corps.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: corps });
  const d = await r.json().catch(() => ({}));
  return d?.success === true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  try {
    if (!LIGHT_COACH_ID || !TURNSTILE_SECRET_KEY) {
      console.error("inscription-light : LIGHT_COACH_ID ou TURNSTILE_SECRET_KEY manquant");
      return json({ error: "Inscriptions momentanément fermées." }, 503);
    }
    const b = await req.json().catch(() => ({}));
    const prenom = String(b.prenom ?? "").trim().slice(0, 60);
    const email = String(b.email ?? "").trim().toLowerCase().slice(0, 200);
    const naissance = String(b.naissance ?? "").trim();
    const consentement = b.consentement === true;
    const jeton = String(b.turnstile ?? "");

    if (!prenom) return json({ error: "Indique ton prénom." }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "Adresse email invalide." }, 400);
    const ans = age(naissance);
    if (ans === null || ans > 110) return json({ error: "Date de naissance invalide." }, 400);
    if (ans < 18) return json({ error: "FITZONE Light est réservé aux personnes de 18 ans et plus." }, 403);
    if (!consentement) return json({ error: "Coche la case pour accepter les conditions." }, 400);

    const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    if (!(await turnstileOk(jeton, ip))) return json({ error: "Vérification anti-robot échouée, réessaie." }, 403);

    const admin = clientAdmin();

    // Limite globale par heure
    const depuis = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin.from("clients").select("id", { count: "exact", head: true })
      .eq("offre", "light").gte("created_at", depuis);
    if ((count ?? 0) >= LIMITE_PAR_HEURE) return json({ error: "Beaucoup d'inscriptions en ce moment, réessaie dans une heure." }, 429);

    // Une seule inscription par adresse : si l'adresse a déjà une fiche, on ne touche à rien.
    // ilike sans joker : % et _ de l'adresse sont pris tels quels (insensible à la casse)
    const { data: dejaFiche } = await admin.from("clients").select("id").ilike("email", email.replace(/[\\%_]/g, (c) => "\\" + c)).limit(1);
    if (dejaFiche && dejaFiche.length) return json(REPONSE_OK);

    const { data: cree, error: errCree } = await admin.auth.admin.createUser({
      email,
      password: crypto.randomUUID() + "Aa1!",
      email_confirm: true,
      user_metadata: { role: "client", first_name: prenom, offre: "light", consentement_le: new Date().toISOString() },
    });
    if (errCree || !cree?.user) {
      // Adresse déjà utilisée par un compte (coach ou autre) : même réponse, rien n'est modifié.
      if (/already|exists|registered|unique|duplicate/i.test(errCree?.message ?? "")) return json(REPONSE_OK);
      console.error("inscription-light createUser :", errCree?.message);
      return json({ error: "Inscription impossible pour le moment, réessaie plus tard." }, 500);
    }
    const userId = cree.user.id;

    const { error: errFiche } = await admin.from("clients").insert([{
      user_id: userId,
      coach_id: LIGHT_COACH_ID,
      first_name: prenom,
      email,
      birth_date: naissance,
      status: "active",
      offre: "light",
      show_chat: false,
      show_tracker: true,
    }]);
    if (errFiche) {
      console.error("inscription-light fiche :", errFiche.message);
      await admin.auth.admin.deleteUser(userId);   // pas de compte sans fiche
      return json({ error: "Inscription impossible pour le moment, réessaie plus tard." }, 500);
    }

    const { data: lien, error: errLien } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: CLIENT_LOGIN_BASE + "?mode=reset" },
    });
    if (errLien || !lien) {
      console.error("inscription-light lien :", errLien?.message);
      return json(REPONSE_OK);
    }
    // Le lien mène à la page, pas à /auth/v1/verify : les antivirus de messagerie « ouvrent » les liens et consommaient
    // le jeton (usage unique) avant la cliente. La page ne l'échange qu'à l'enregistrement du mot de passe.
    const url = `${CLIENT_LOGIN_BASE}?mode=reset&th=${encodeURIComponent(lien.properties.hashed_token)}`;
    const prenomHtml = prenom.replace(/[<>&"']/g, "");
    const html = `<div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;max-width:520px;margin:0 auto;padding:32px 20px;background:#f8f7f3">
      <div style="text-align:center;margin-bottom:28px">
        <div style="display:inline-block;width:48px;height:48px;background:linear-gradient(135deg,#8a6a1a,#c49a2a);border-radius:12px;line-height:48px;font-size:22px;font-weight:900;color:#1a1916">F</div>
        <div style="font-size:20px;font-weight:800;color:#1a1916;margin-top:8px">FITZONE <span style="color:#c49a2a">Light</span></div>
      </div>
      <div style="background:white;border-radius:14px;padding:28px 24px">
        <h2 style="text-align:center;font-size:20px;color:#1a1916;margin:0 0 8px">Bienvenue ${prenomHtml} !</h2>
        <p style="text-align:center;font-size:14px;color:#6b6456;line-height:1.6;margin:0 0 8px">Ton espace FITZONE Light est prêt : entraînement, nutrition, habitudes et communauté, au même endroit. Il te reste à créer ton mot de passe.</p>
        <div style="text-align:center;margin:24px 0 12px">
          <a href="${url}" style="display:inline-block;padding:16px 36px;background:linear-gradient(135deg,#b8882a,#e8b84a);color:#1a1916;font-weight:800;font-size:15px;text-decoration:none;border-radius:10px">Créer mon mot de passe</a>
        </div>
        <div style="text-align:center;font-size:11px;color:#9e9488;margin-top:10px">Ce lien est personnel et valable 24 h.</div>
      </div>
      <div style="text-align:center;margin-top:24px;font-size:11px;color:#9e9488">Tu reçois cet email car cette adresse a été inscrite sur FITZONE Light. Si ce n'est pas toi, ignore-le : le compte restera inutilisable.</div>
    </div>`;
    if (RESEND_API_KEY) {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: SENDER, to: email, subject: "Bienvenue sur FITZONE Light — crée ton mot de passe", html }),
      });
      if (!r.ok) console.error("inscription-light Resend :", r.status, await r.text());
    } else console.error("inscription-light : RESEND_API_KEY absente");

    return json(REPONSE_OK);
  } catch (e) {
    console.error("inscription-light :", e instanceof Error ? e.message : e);
    return json({ error: "Inscription impossible pour le moment, réessaie plus tard." }, 500);
  }
});
