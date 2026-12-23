import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin, exigerCompte, Refus, reponseRefus } from "../_shared/securite.ts";
import { envoyerPush } from "../_shared/webpush.ts";

// Notifications sur téléphone (app cliente) et ordinateur (dashboard).
// Actions (toujours avec une session) :
//   abonner     { subscription }   enregistre cet appareil pour la personne connectée
//   desabonner  { endpoint }       retire cet appareil
//   tester      {}                 envoie une notification d'essai à ses propres appareils
//   message     { message_id }     prévient le destinataire d'un message que l'appelant vient d'envoyer
//   bilan       { bilan_id }       prévient le coach qu'une cliente vient d'envoyer son bilan (le sien, il y a moins de 10 min)
//   commu       { evt, id }        communauté : like | commentaire | post | abonne | demande | accepte, action faite par l'appelant
//                                  il y a moins de 10 min ; chaque destinataire selon ses préférences (notif_prefs)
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

// Préférences : true par défaut quand le membre n'a rien réglé
async function accepte(admin: Admin, clientIds: string[], cle: string): Promise<string[]> {
  if (!clientIds.length) return [];
  const { data } = await admin.from("notif_prefs").select("*").in("client_id", clientIds);
  const refus = new Set((data ?? []).filter((p: Record<string, unknown>) => p[cle] === false).map((p: Record<string, unknown>) => String(p.client_id)));
  return clientIds.filter((id) => !refus.has(id));
}
async function comptes(admin: Admin, clientIds: string[]): Promise<{ id: string; user_id: string }[]> {
  if (!clientIds.length) return [];
  const { data } = await admin.from("clients").select("id, user_id").in("id", clientIds).not("user_id", "is", null);
  return (data ?? []).map((c: Record<string, unknown>) => ({ id: String(c.id), user_id: String(c.user_id) }));
}
async function pseudo(admin: Admin, clientId: string): Promise<string> {
  const { data } = await admin.from("communaute_profils").select("pseudo").eq("client_id", clientId).maybeSingle();
  return String(data?.pseudo ?? "Un membre");
}
const recent = (iso: unknown) => Date.now() - new Date(String(iso)).getTime() < 10 * 60 * 1000;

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
        if (!(await accepte(admin, [String(cliente.id)], "coach")).length) return json({ ok: true, envoyes: 0 });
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

    if (action === "bilan") {
      if (!moi.clientId) throw new Refus(403, "Réservé aux clientes");
      const id = Number(corps.bilan_id);
      if (!Number.isSafeInteger(id) || id <= 0) return json({ error: "Identifiant invalide" }, 400);
      const { data: b } = await admin.from("bilans").select("id, client_id, coach_id, titre, created_at").eq("id", id).maybeSingle();
      if (!b) return json({ error: "Bilan introuvable" }, 404);
      if (String(b.client_id) !== moi.clientId) throw new Refus(403, "Ce bilan n'est pas le tien");
      if (!recent(b.created_at)) return json({ ok: true, envoyes: 0 });
      const { data: cliente } = await admin.from("clients").select("first_name, coach_id").eq("id", b.client_id).maybeSingle();
      const { data: coach } = await admin.from("coaches").select("user_id").eq("id", b.coach_id ?? cliente?.coach_id).maybeSingle();
      const n = await notifier(admin, coach?.user_id ? [String(coach.user_id)] : [], {
        title: "Bilan de " + (cliente?.first_name || "ta cliente"),
        body: apercu(b.titre) || "Nouveau bilan à lire",
        url: SITE + "dashboard.html#bilan=" + b.client_id,
        tag: "fz-bilan-" + b.client_id,
      });
      return json({ ok: true, envoyes: n });
    }

    if (action === "commu") {
      if (!moi.clientId) return json({ ok: true, envoyes: 0 });
      const evt = String(corps.evt ?? ""), id = String(corps.id ?? "");
      if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "Identifiant invalide" }, 400);
      const qui = await pseudo(admin, moi.clientId);
      let cibles: string[] = [], cle = "", donnees: Record<string, unknown> = {}, type = "commu";
      const envoyer = async (qui_: string[], cle_: string, d: Record<string, unknown>) => {
        const cs = await comptes(admin, await accepte(admin, qui_.filter((c) => c !== moi.clientId), cle_));
        if (!cs.length) return 0;
        await admin.from("notifications").insert(cs.map((c) => ({ client_id: c.id, type, title: String(d.title), body: String(d.body ?? "") })));
        return await notifier(admin, cs.map((c) => c.user_id), { ...d, url: SITE + "client.html#commu" });
      };
      if (evt === "like" || evt === "commentaire") {
        let postId = id;
        if (evt === "like") {
          const { data: l } = await admin.from("post_likes").select("post_id, created_at").eq("post_id", id).eq("client_id", moi.clientId).maybeSingle();
          if (!l || !recent(l.created_at)) return json({ ok: true, envoyes: 0 });
        } else {
          const { data: c } = await admin.from("post_commentaires").select("post_id, client_id, texte, created_at, reponse_a").eq("id", id).maybeSingle();
          if (!c || String(c.client_id) !== moi.clientId || !recent(c.created_at)) return json({ ok: true, envoyes: 0 });
          postId = String(c.post_id);
          donnees.body = apercu(c.texte);
          if (c.reponse_a) {
            // Réponse : on prévient l'auteur du commentaire d'origine ; l'auteur de la publication reçoit le « a commenté » habituel
            const { data: o } = await admin.from("post_commentaires").select("client_id, post_id").eq("id", c.reponse_a).maybeSingle();
            const { data: p0 } = await admin.from("posts").select("client_id").eq("id", postId).maybeSingle();
            if (!o || String(o.post_id) !== postId) return json({ ok: true, envoyes: 0 });
            const auteurCom = String(o.client_id), auteurPost = p0 ? String(p0.client_id) : "";
            let n = await envoyer([auteurCom], "commentaires", { title: qui + " a répondu à ton commentaire", body: donnees.body, tag: "fz-commu-" + postId + "-r" });
            if (auteurPost && auteurPost !== auteurCom) n += await envoyer([auteurPost], "commentaires", { title: qui + " a commenté", body: donnees.body, tag: "fz-commu-" + postId });
            return json({ ok: true, envoyes: n });
          }
        }
        const { data: p } = await admin.from("posts").select("client_id, titre").eq("id", postId).maybeSingle();
        if (!p || String(p.client_id) === moi.clientId) return json({ ok: true, envoyes: 0 });
        cibles = [String(p.client_id)];
        cle = evt === "like" ? "jaime" : "commentaires";
        donnees = { title: evt === "like" ? qui + " aime ta publication" : qui + " a commenté", body: evt === "like" ? apercu(p.titre) : donnees.body, tag: "fz-commu-" + postId };
      } else if (evt === "post") {
        const { data: p } = await admin.from("posts").select("client_id, type, titre, created_at, audience").eq("id", id).maybeSingle();
        if (!p || String(p.client_id) !== moi.clientId || !recent(p.created_at)) return json({ ok: true, envoyes: 0 });
        const { data: abs } = await admin.from("commu_abonnements").select("suiveur").eq("suivi", moi.clientId).eq("statut", "accepte").limit(1000);
        cibles = (abs ?? []).map((a: Record<string, unknown>) => String(a.suiveur));
        if (p.audience === "amis" && cibles.length) {
          // Réservée aux amis : seulement les abonnés que l'auteur suit aussi
          const { data: retour } = await admin.from("commu_abonnements").select("suivi").eq("suiveur", moi.clientId).eq("statut", "accepte").in("suivi", cibles);
          const amis = new Set((retour ?? []).map((a: Record<string, unknown>) => String(a.suivi)));
          cibles = cibles.filter((c) => amis.has(c));
        }
        cle = "abonnements";
        donnees = { title: qui + (p.type === "repas" ? " a partagé un repas" : " a publié une séance"), body: apercu(p.titre), tag: "fz-post-" + id };
      } else if (evt === "abonne" || evt === "demande") {
        const { data: a } = await admin.from("commu_abonnements").select("created_at, statut").eq("suiveur", moi.clientId).eq("suivi", id).maybeSingle();
        if (!a || !recent(a.created_at)) return json({ ok: true, envoyes: 0 });
        cibles = [id];
        cle = "abonnes";
        donnees = a.statut === "attente"
          ? { title: qui + " veut te suivre", body: "Accepte sa demande depuis ton profil communauté.", tag: "fz-abonne-" + moi.clientId }
          : { title: qui + " te suit", body: "Ouvre la communauté pour voir ses séances.", tag: "fz-abonne-" + moi.clientId };
      } else if (evt === "accepte") {
        const { data: a } = await admin.from("commu_abonnements").select("created_at, statut").eq("suiveur", moi.clientId).eq("suivi", id).maybeSingle();
        const { data: b } = await admin.from("commu_abonnements").select("statut").eq("suiveur", id).eq("suivi", moi.clientId).maybeSingle();
        if (!a || a.statut !== "accepte" || !recent(a.created_at) || !b || b.statut !== "accepte") return json({ ok: true, envoyes: 0 });
        cibles = [id];
        cle = "abonnes";
        donnees = { title: qui + " a accepté ta demande", body: "Vous voyez maintenant les publications l'un de l'autre.", tag: "fz-abonne-" + moi.clientId };
      } else return json({ error: "Événement inconnu" }, 400);
      return json({ ok: true, envoyes: await envoyer(cibles, cle, donnees) });
    }

    return json({ error: "Action inconnue" }, 400);
  } catch (err) {
    if (err instanceof Refus) return reponseRefus(err);
    console.error("[push]", err);
    return json({ error: err instanceof Error ? err.message : "Erreur inconnue" }, 500);
  }
});
