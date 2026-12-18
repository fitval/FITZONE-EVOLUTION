// Notifications push vers les comptes (téléphone, ordinateur) : même envoi que la fonction push,
// partagé ici pour les fonctions planifiées. La table push_abonnements n'est lue qu'avec la clé secrète.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { envoyerPush } from "./webpush.ts";

function vapid() {
  const publique = Deno.env.get("VAPID_PUBLIC_KEY");
  const privee = Deno.env.get("VAPID_PRIVATE_KEY");
  if (!publique || !privee) throw new Error("Clés VAPID absentes des secrets Supabase");
  return { publique, privee, sujet: "https://fitval.github.io/FITZONE-EVOLUTION/" };
}

// Envoie à tous les appareils des comptes donnés ; supprime les abonnements expirés.
export async function notifierComptes(admin: SupabaseClient, userIds: string[], donnees: Record<string, unknown>): Promise<number> {
  if (!userIds.length) return 0;
  const { data: abos, error } = await admin.from("push_abonnements").select("id, endpoint, p256dh, auth").in("user_id", userIds);
  if (error) throw new Error("Lecture des abonnements : " + error.message);
  const cles = vapid();
  let envoyes = 0;
  await Promise.all((abos ?? []).map(async (a) => {
    try {
      const statut = await envoyerPush(a, donnees, cles);
      if (statut === 404 || statut === 410) await admin.from("push_abonnements").delete().eq("id", a.id);
      else if (statut >= 200 && statut < 300) {
        envoyes++;
        await admin.from("push_abonnements").update({ dernier_envoi: new Date().toISOString() }).eq("id", a.id);
      }
    } catch (e) {
      console.warn("[notifs] envoi impossible", e instanceof Error ? e.message : e);
    }
  }));
  return envoyes;
}

// La cliente accepte-t-elle ce type de notification ? (notif_prefs, vrai par défaut)
export async function accepteNotif(admin: SupabaseClient, clientId: string, cle: string): Promise<boolean> {
  const { data } = await admin.from("notif_prefs").select("*").eq("client_id", clientId).maybeSingle();
  return !(data && (data as Record<string, unknown>)[cle] === false);
}
