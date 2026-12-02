import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin, exigerCompte, Refus, reponseRefus } from "../_shared/securite.ts";
import { envoyerPush } from "../_shared/webpush.ts";

// Notifications sur téléphone (app cliente) et ordinateur (dashboard).
// Actions (toujours avec une session) :
//   abonner     { subscription }   enregistre cet appareil pour la personne connectée
//   desabonner  { endpoint }       retire cet appareil
//   tester      {}                 envoie une notification d'essai à ses propres appareils
//   message     { message_id }     prévient le destinataire d'un message que l'appelant vient d'envoyer
// La table push_abonnements n'est lisible que par cette fonction (clé secrète).

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SITE = "https://fitval.github.io/FITZONE-EVOLUTION/fitzone_deploy/";

function vapid() {
  const publique = Deno.env.get("VAPID_PUBLIC_KEY");
  const privee = Deno.env.get("VAPID_PRIVATE_KEY");
  if (!publique || !privee) throw new Error("Clés VAPID absentes des secrets Supabase");
  return { publique, privee, sujet: "https://fitval.github.io/FITZONE-EVOLUTION/" };
}

type Admin = ReturnType<typeof clientAdmin>;

// Envoie à tous les appareils des comptes donnés ; supprime les abonnements expirés.
async function notifier(admin: Admin, userIds: string[], donnees: Record<string, unknown>): Promise<number> {
  if (!userIds.length) return 0;
  const { data: abos, error } = await admin.from("push_abonnements").select("id, endpoint, p256dh, auth").in("user_id", userIds);
  if (error) throw new Error("Lecture des abonnements : " + error.message);
  const cles = vapid();
  let envoyes = 0;
  await Promise.all((abos ?? []).map(async (a) => {
    try {
      const statut = await envoyerPush(a, donnees, cles);
      if (statut === 404 || statut === 410) {
        await admin.from("push_abonnements").delete().eq("id", a.id);
      } else if (statut >= 200 && statut < 300) {
        envoyes++;
        await admin.from("push_abonnements").update({ dernier_envoi: new Date().toISOString() }).eq("id", a.id);
      } else {
        console.warn("[push] refus du service", statut, new URL(a.endpoint).host);
      }
    } catch (e) {
      console.warn("[push] envoi impossible", new URL(a.endpoint).host, e instanceof Error ? e.message : e);
    }
  }));
  return envoyes;
}

const apercu = (t: unknown) => {
  const s = String(t ?? "").replace(/\s+/g, " ").trim();
  return s.length > 120 ? s.slice(0, 117) + "…" : s;
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = clientAdmin();
    const moi = await exigerCompte(req, admin);
    const corps = await req.json().catch(() => ({}));
    const action = String(corps.action ?? "");

    if (action === "abonner") {
      const s = corps.subscription ?? {};
      const endpoint = String(s.endpoint ?? "");
      const p256dh = String(s.keys?.p256dh ?? "");
      const auth = String(s.keys?.auth ?? "");
      if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !p256dh || !auth) return json({ error: "Abonnement invalide" }, 400);
      const role = moi.coachId ? "coach" : "client";
      const { error } = await admin.from("push_abonnements").upsert(
        { user_id: moi.user.id, role, endpoint, p256dh, auth },
        { onConflict: "endpoint" },
      );
      if (error) return json({ error: "Enregistrement impossible : " + error.message }, 500);
      return json({ ok: true });
    }

    if (action === "desabonner") {
      const endpoint = String(corps.endpoint ?? "");
      await admin.from("push_abonnements").delete().eq("endpoint", endpoint).eq("user_id", moi.user.id);
      return json({ ok: true });
    }

    if (action === "tester") {
      const n = await notifier(admin, [moi.user.id], {
        title: "FITZONE EVOLUTION",
        body: "Les notifications sont activées sur cet appareil.",
        url: moi.coachId ? SITE + "dashboard.html" : SITE + "client.html#coach",
        tag: "fz-test",
      });
      return json({ ok: true, envoyes: n });
    }

    if (action === "message") {
      const id = String(corps.message_id ?? "");
      const { data: m } = await admin.from("messages").select("id, client_id, coach_id, sender, body, created_at").eq("id", id).maybeSingle();
      if (!m) return json({ error: "Message introuvable" }, 404);
      // Uniquement un message récent, envoyé par l'appelant lui-même
      if (Date.now() - new Date(m.created_at).getTime() > 10 * 60 * 1000) return json({ ok: true, envoyes: 0 });
      const { data: cliente } = await admin.from("clients").select("id, user_id, first_name, coach_id").eq("id", m.client_id).maybeSingle();
      if (!cliente) return json({ ok: true, envoyes: 0 });

      if (m.sender === "client") {
        if (moi.clientId !== String(m.client_id)) throw new Refus(403, "Ce message n'est pas le tien");
        const { data: coach } = await admin.from("coaches").select("user_id").eq("id", m.coach_id ?? cliente.coach_id).maybeSingle();
        const n = await notifier(admin, coach?.user_id ? [String(coach.user_id)] : [], {
          title: "Message de " + (cliente.first_name || "ta cliente"),
          body: apercu(m.body) || "Nouveau message",
          url: SITE + "dashboard.html#msg=" + m.client_id,
          tag: "fz-msg-" + m.client_id,
        });
        return json({ ok: true, envoyes: n });
      }
      if (m.sender === "coach") {
        if (!moi.coachId) throw new Refus(403, "Réservé aux coachs");
        if (!cliente.user_id) return json({ ok: true, envoyes: 0 });
        const n = await notifier(admin, [String(cliente.user_id)], {
          title: "Ton coach t'a écrit",
          body: apercu(m.body) || "Nouveau message",
          url: SITE + "client.html#coach",
          tag: "fz-msg",
          badge: true,
        });
        return json({ ok: true, envoyes: n });
      }
      return json({ ok: true, envoyes: 0 });
    }

    return json({ error: "Action inconnue" }, 400);
  } catch (err) {
    if (err instanceof Refus) return reponseRefus(err);
    console.error("[push]", err);
    return json({ error: err instanceof Error ? err.message : "Erreur inconnue" }, 500);
  }
});
