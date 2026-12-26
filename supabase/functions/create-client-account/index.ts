import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin, exigerCoach, Refus, reponseRefus } from "../_shared/securite.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY")!;
const SENDER = "Fitzone Evolution <noreply@fitzone-evolution.cloud>";
const CLIENT_LOGIN_BASE = "https://fitval.github.io/FITZONE-EVOLUTION/fitzone_deploy/client-login.html";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;

    // Réservé aux coachs connectés, vérifié avant même de lire la demande.
    const supabaseAdmin = clientAdmin();
    const { coachId, role } = await exigerCoach(req, supabaseAdmin);

    const { email, first_name, last_name, has_contract, coach_name } = await req.json();
    if (!email) {
      return new Response(
        JSON.stringify({ error: "Email requis" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tempPassword = crypto.randomUUID() + "Aa1!";
    let userId: string | null = null;
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { role: "client", first_name, last_name }
    });

    if (authError) {
      // Compte déjà existant → on continue (idempotent). L'userId sera résolu
      // via generateLink ci-dessous (qui renvoie l'utilisateur), pas via
      // listUsers() qui est paginé (50/page) et rate les comptes au-delà.
      const msg = (authError.message || "").toLowerCase();
      const alreadyExists = /already|exists|registered|unique|duplicate/.test(msg);
      if (!alreadyExists) {
        return new Response(
          JSON.stringify({ error: authError.message }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      userId = authData.user.id;
    }

    // Single CTA: recovery link → client-login.html in "reset" mode
    // After the user sets their password, client-login.html redirects to
    // the right place (contract signing, questionnaire or app) based on status.
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: CLIENT_LOGIN_BASE + '?mode=reset' }
    });
    if (linkError || !linkData) {
      return new Response(
        JSON.stringify({ error: "Lien de connexion impossible à générer : " + (linkError?.message || "réponse vide") }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    // Récupère l'userId depuis le lien si le compte existait déjà
    if (!userId) {
      userId = (linkData.user as { id?: string } | undefined)?.id || null;
    }
    // Filet de sécurité : pagination complète de listUsers si toujours introuvable
    if (!userId) {
      for (let page = 1; page <= 20 && !userId; page++) {
        const { data: lu } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
        const found = lu?.users?.find((u: { email?: string }) => u.email === email);
        if (found) userId = found.id;
        if (!lu?.users?.length) break;
      }
    }
    if (!userId) {
      return new Response(
        JSON.stringify({ error: "Compte introuvable pour " + email }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Une adresse déjà utilisée par un coach, ou par la cliente d'un autre coach, n'est jamais rattachée ici.
    const [{ data: estCoach }, { data: fiches }] = await Promise.all([
      supabaseAdmin.from("coaches").select("id").eq("user_id", userId).maybeSingle(),
      supabaseAdmin.from("clients").select("coach_id").eq("user_id", userId),
    ]);
    const autreCoach = (fiches || []).some((f: { coach_id: string | null }) => f.coach_id && f.coach_id !== coachId);
    if (estCoach || (autreCoach && !["admin", "super_admin"].includes(role))) {
      return new Response(
        JSON.stringify({ error: estCoach
          ? "Cette adresse est celle d'un compte coach : utilise une autre adresse pour la cliente."
          : "Cette adresse est déjà utilisée par une cliente d'un autre coach." }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    // Le lien mène à la page, pas à /auth/v1/verify : les antivirus de messagerie « ouvrent » les liens et consommaient
    // le jeton (usage unique) avant la cliente. La page ne l'échange qu'à l'enregistrement du mot de passe.
    const passwordUrl = `${CLIENT_LOGIN_BASE}?mode=reset&th=${encodeURIComponent(linkData.properties.hashed_token)}`;

    const coachLine = coach_name ? ` par ${coach_name}` : "";
    const subject = has_contract
      ? "🎉 Ton accompagnement Fitzone est prêt — crée ton mot de passe"
      : "🎉 Bienvenue sur Fitzone Evolution — crée ton mot de passe";

    const nextSteps = has_contract
      ? `
        <div style="background:#fef9e7;border-left:4px solid #c49a2a;padding:14px 16px;border-radius:8px;margin:16px 0;font-size:13px;color:#5c4a18;line-height:1.7">
          Une fois ton mot de passe créé, tu vas enchaîner automatiquement :<br>
          <strong>1.</strong> Signature électronique de ton contrat de coaching<br>
          <strong>2.</strong> Questionnaire d'intégration<br>
          <strong>3.</strong> Accès aux modules vidéo
        </div>`
      : `
        <div style="background:#fef9e7;border-left:4px solid #c49a2a;padding:14px 16px;border-radius:8px;margin:16px 0;font-size:13px;color:#5c4a18;line-height:1.7">
          Une fois ton mot de passe créé, tu accéderas au questionnaire d'intégration puis à tes modules vidéo.
        </div>`;

    const emailHtml = `<div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif;max-width:520px;margin:0 auto;padding:32px 20px;background:#f8f7f3">
      <div style="text-align:center;margin-bottom:28px">
        <div style="display:inline-block;width:48px;height:48px;background:linear-gradient(135deg,#8a6a1a,#c49a2a);border-radius:12px;line-height:48px;font-size:22px;font-weight:900;color:#1a1916">F</div>
        <div style="font-size:20px;font-weight:800;color:#1a1916;margin-top:8px">FITZONE <span style="color:#c49a2a">EVOLUTION</span></div>
      </div>
      <div style="background:white;border-radius:14px;padding:28px 24px;box-shadow:0 1px 3px rgba(0,0,0,.04)">
        <h2 style="text-align:center;font-size:20px;color:#1a1916;margin:0 0 8px">Bienvenue ${first_name || ""} !</h2>
        <p style="text-align:center;font-size:14px;color:#6b6456;line-height:1.6;margin:0 0 8px">Ton espace a été créé${coachLine}. Pour commencer, crée ton mot de passe :</p>
        ${nextSteps}
        <div style="text-align:center;margin:24px 0 12px">
          <a href="${passwordUrl}" style="display:inline-block;padding:16px 36px;background:linear-gradient(135deg,#b8882a,#e8b84a);color:#1a1916;font-weight:800;font-size:15px;text-decoration:none;border-radius:10px">🔐 Définir mon mot de passe</a>
        </div>
        <div style="text-align:center;font-size:11px;color:#9e9488;margin-top:10px">Ce lien est personnel et valable 24h.</div>
      </div>
      <div style="text-align:center;margin-top:24px;font-size:11px;color:#9e9488">Fitzone Evolution &copy; 2025 — Tu reçois cet email car un coach t'a invité(e). Si ce n'est pas toi, ignore-le.</div>
    </div>`;

    let emailSent = false;
    let emailError: string | null = null;
    if (RESEND_API_KEY) {
      const resendResp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: SENDER, to: email, subject, html: emailHtml }),
      });
      if (resendResp.ok) {
        emailSent = true;
      } else {
        emailError = `Resend ${resendResp.status}: ${await resendResp.text()}`;
        console.error("Resend error:", emailError);
      }
    } else {
      emailError = "RESEND_API_KEY non configurée";
      console.warn("RESEND_API_KEY not set — email not sent");
    }

    // Le compte est créé : on renvoie 200 même si l'email a échoué (non bloquant),
    // mais on remonte email_sent + email_error pour un message clair côté coach.
    return new Response(
      JSON.stringify({ user_id: userId, email, email_sent: emailSent, email_error: emailError }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    if (error instanceof Refus) return reponseRefus(error);
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("create-client-account error:", errMsg);
    return new Response(
      JSON.stringify({ error: errMsg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
