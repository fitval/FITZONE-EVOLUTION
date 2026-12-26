import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin, exigerCoach, Refus } from "../_shared/securite.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const SENDER = "Fitzone Evolution <noreply@fitzone-evolution.cloud>";

// Seules pages de retour acceptées quand l'appel ne vient pas d'un coach connecté.
// Les variantes sans .html sont servies par GitHub Pages (signet, adresse tapée) : sans elles,
// « mot de passe oublié » échouerait en silence, la réponse étant neutre.
const REDIRECTIONS_PUBLIQUES = [
  "https://fitval.github.io/FITZONE-EVOLUTION/fitzone_deploy/login.html",
  "https://fitval.github.io/FITZONE-EVOLUTION/fitzone_deploy/login",
  "https://fitval.github.io/FITZONE-EVOLUTION/fitzone_deploy/client-login.html",
  "https://fitval.github.io/FITZONE-EVOLUTION/fitzone_deploy/client-login",
];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Réponse des appels sans session coach : identique que le compte existe ou non.
function reponseNeutre(): Response {
  return new Response(
    JSON.stringify({ success: true }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
}

const ENVOIS_PAR_EMAIL = 3;
const ENVOIS_TOTAL = 30;

// Compte les demandes publiques de la dernière heure (table email_envois_publics) et enregistre celle-ci.
// Si la table n'est pas encore créée, on laisse passer : « mot de passe oublié » ne doit pas tomber en panne.
async function envoiPublicAutorise(admin: ReturnType<typeof clientAdmin>, email: string): Promise<boolean> {
  const adresse = email.trim().toLowerCase();
  const depuis = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const [parEmail, total] = await Promise.all([
    admin.from("email_envois_publics").select("id", { count: "exact", head: true }).eq("email", adresse).gte("created_at", depuis),
    admin.from("email_envois_publics").select("id", { count: "exact", head: true }).gte("created_at", depuis),
  ]);
  if (parEmail.error || total.error) {
    console.warn("send-email : limite non vérifiée", parEmail.error?.message || total.error?.message);
    return true;
  }
  if ((parEmail.count ?? 0) >= ENVOIS_PAR_EMAIL || (total.count ?? 0) >= ENVOIS_TOTAL) return false;
  await admin.from("email_envois_publics").insert({ email: adresse });
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAdmin = clientAdmin();

    // « Mot de passe oublié » doit marcher sans connexion. Un coach connecté garde le
    // comportement complet ; tout autre appel est restreint (recovery, pages du site, réponse neutre).
    let estCoach = false;
    try {
      await exigerCoach(req, supabaseAdmin);
      estCoach = true;
    } catch (err) {
      if (!(err instanceof Refus)) throw err;
    }

    const { email, type, redirect_to } = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Email requis" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!estCoach && !REDIRECTIONS_PUBLIQUES.includes(redirect_to)) {
      return reponseNeutre();
    }

    // Sans session coach : au plus ENVOIS_PAR_EMAIL demandes par heure pour une même adresse,
    // ENVOIS_TOTAL pour l'ensemble. Au-delà, même réponse neutre, rien n'est envoyé.
    if (!estCoach && !(await envoiPublicAutorise(supabaseAdmin, String(email)))) {
      return reponseNeutre();
    }

    // Generate the recovery/invite link via admin API
    // Sans session coach, jamais d'invite : elle CRÉE un compte.
    const linkType = estCoach && type === "invite" ? "invite" : "recovery";
    const { data, error } = await supabaseAdmin.auth.admin.generateLink({
      type: linkType,
      email,
      options: { redirectTo: redirect_to || "" }
    });

    if (error) {
      if (!estCoach) return reponseNeutre();
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build the confirmation URL using the hashed_token
    const props = data.properties;
    // Add ?mode=reset to redirect_to so the page knows to show reset form
    const redirectWithMode = redirect_to ? (redirect_to + (redirect_to.includes('?') ? '&' : '?') + 'mode=reset') : '';
    // Espace cliente : lien direct vers la page (jeton échangé seulement à l'enregistrement du mot de passe),
    // pour que les antivirus de messagerie qui « ouvrent » les liens ne le consomment pas.
    const versClient = linkType === "recovery" && /\/client-login(\.html)?(\?|$)/.test(String(redirect_to || ""));
    const confirmUrl = versClient
      ? `${redirectWithMode}&th=${encodeURIComponent(props.hashed_token)}`
      : `${supabaseUrl}/auth/v1/verify?token=${props.hashed_token}&type=${linkType}&redirect_to=${encodeURIComponent(redirectWithMode)}`;

    // Email templates
    const baseStyle = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue',sans-serif;max-width:480px;margin:0 auto;padding:32px 20px">
        <div style="text-align:center;margin-bottom:28px">
          <div style="display:inline-block;width:48px;height:48px;background:linear-gradient(135deg,#8a6a1a,#c49a2a);border-radius:12px;line-height:48px;font-size:22px;font-weight:900;color:#1a1916">F</div>
          <div style="font-size:20px;font-weight:800;color:#1a1916;margin-top:8px">FITZONE <span style="color:#c49a2a">EVOLUTION</span></div>
        </div>`;
    const btnStyle = `display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#b8882a,#e8b84a);color:#1a1916;font-weight:700;font-size:15px;text-decoration:none;border-radius:10px`;
    const footer = `<div style="text-align:center;margin-top:28px;font-size:11px;color:#9e9488">Fitzone Evolution &copy; 2025</div></div>`;

    let subject: string;
    let html: string;

    if (linkType === "invite") {
      subject = "Bienvenue sur Fitzone Evolution !";
      html = `${baseStyle}
        <h2 style="text-align:center;font-size:18px;color:#1a1916;margin-bottom:8px">Ton compte a ete cree !</h2>
        <p style="text-align:center;font-size:14px;color:#6b6456;line-height:1.6;margin-bottom:24px">Clique ci-dessous pour definir ton mot de passe et acceder a ton espace.</p>
        <div style="text-align:center"><a href="${confirmUrl}" style="${btnStyle}">Definir mon mot de passe</a></div>
        <p style="text-align:center;font-size:12px;color:#9e9488;margin-top:20px">Ce lien est valable 24h.</p>
        ${footer}`;
    } else {
      subject = "Reinitialise ton mot de passe";
      html = `${baseStyle}
        <h2 style="text-align:center;font-size:18px;color:#1a1916;margin-bottom:8px">Reinitialisation du mot de passe</h2>
        <p style="text-align:center;font-size:14px;color:#6b6456;line-height:1.6;margin-bottom:24px">Clique ci-dessous pour definir un nouveau mot de passe.</p>
        <div style="text-align:center"><a href="${confirmUrl}" style="${btnStyle}">Reinitialiser mon mot de passe</a></div>
        <p style="text-align:center;font-size:12px;color:#9e9488;margin-top:20px">Si tu n'as pas demande cette reinitialisation, ignore ce message.</p>
        ${footer}`;
    }

    // Send via Resend API
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: SENDER, to: email, subject, html }),
    });

    const result = await res.json();

    if (!res.ok) {
      console.error("Resend error:", result);
      // Seuls les comptes existants arrivent ici : une erreur visible trahirait leur existence.
      if (!estCoach) return reponseNeutre();
      return new Response(
        JSON.stringify({ error: "Erreur envoi email" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("send-email error:", msg);
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
