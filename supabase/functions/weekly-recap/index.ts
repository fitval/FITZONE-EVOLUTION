import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { avecEffort, clientIA, erreurIA, texteReponse, MODELE_STANDARD } from "../_shared/ia.ts";
import { clientAdmin, exigerCoach, Refus, reponseRefus } from "../_shared/securite.ts";

// Récap hebdo : le dashboard calcule les chiffres, l'IA n'écrit que le commentaire.
// Aucun chiffre n'est inventé ici — le prompt interdit d'en produire d'autres.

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
    // Réservé aux coachs connectés, vérifié avant toute lecture de la demande et tout appel à l'IA.
    await exigerCoach(req, clientAdmin());

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "ANTHROPIC_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { prenom, objectif, stats } = await req.json();
    if (!stats) {
      return new Response(
        JSON.stringify({ error: "Missing stats" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const client = clientIA(apiKey);

    const prompt = `Tu écris pour un coach sportif qui ouvre la fiche d'un de ses clients. Il veut comprendre en 15 secondes comment ce client a utilisé l'application cette semaine, et quoi lui dire.

CLIENT : ${prenom || "Client"}${objectif ? `\nOBJECTIF : ${objectif}` : ""}

CHIFFRES DE LA SEMAINE (déjà calculés, ne les recalcule pas) :
${JSON.stringify(stats, null, 2)}

Comment lire ces chiffres :
- rapports.faits / 7 : jours où il a rempli son suivi quotidien dans l'app
- seances.faites / seances.prevues : séances de musculation enregistrées vs prévues au programme
- activites.nb : séances libres (cardio, marche, sport) en plus du programme
- repas.valides / repas.prevus : repas du menu qu'il a cochés comme mangés
- tracking.jours / 7 : jours où il a saisi au moins un aliment
- bilan.envoye : a-t-il envoyé son bilan hebdomadaire
- poids.delta : évolution du poids sur la semaine, en kg
- "precedent" : la même valeur la semaine d'avant, pour situer la tendance
- jours[] : le détail jour par jour

RÈGLES :
- Écris en français, en tutoyant le coach ("ton client", "il/elle").
- Aucun chiffre qui ne vient pas des données ci-dessus. Si une donnée vaut 0 ou null, c'est peut-être qu'il n'a rien fait OU que le coach n'a rien prévu (ex : prevues=0 = pas de programme assigné) — ne conclus pas à un abandon dans ce cas, signale simplement qu'il n'y a rien à mesurer.
- Une donnée qui monte ou descend par rapport à "precedent" mérite d'être nommée.
- Pas de félicitations creuses ni de langue de bois : si le suivi est mauvais, dis-le.

FORMAT (exactement 3 parties, pas de titres en gras, pas de markdown) :
1. Une phrase qui résume la semaine.
2. "Ce qui va :" puis 1 à 3 puces courtes commençant par "- ".
3. "À surveiller :" puis 1 à 3 puces courtes commençant par "- ", dont la dernière est une action concrète que le coach peut faire ou dire cette semaine.

Maximum 130 mots au total.`;

    const message = await client.messages.create(avecEffort({
      model: MODELE_STANDARD,
      max_tokens: 6000, // le raisonnement partage ce budget
      messages: [{ role: "user", content: prompt }],
    }, "medium"));

    // Réponse coupée, refusée ou vide → erreur explicite (voir _shared/ia.ts).
    const summary = texteReponse(message);

    return new Response(
      JSON.stringify({ summary, model: message.model, usage: message.usage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    if (err instanceof Refus) return reponseRefus(err);
    console.error("[WEEKLY-RECAP]", err);
    const e = erreurIA(err);
    return new Response(
      JSON.stringify({ error: e.message }),
      { status: e.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
