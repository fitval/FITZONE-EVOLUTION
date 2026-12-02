import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientAdmin } from "../_shared/securite.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Colonnes de la table questionnaires qu'une cliente peut remplir (id, created_at et client_id exclus).
const COLONNES = new Set([
  "sex", "age", "height_cm", "weight_kg", "activity_level", "goal", "meals_per_day", "prep_time_max",
  "diet_type", "allergies", "weeks", "carb_cycling", "include_desserts", "free_meal", "notes", "submitted_at",
  "phone", "profession", "has_children", "main_goal_detail", "weight_goal", "goal_deadline", "motivation_score",
  "injuries", "medications", "gym_name", "home_equipment", "training_days", "session_duration",
  "disliked_exercises", "previous_program", "previous_diet", "meal_habits", "favorite_foods", "food_relationship",
  "diet_variations", "daily_steps", "sleep_hours", "sleep_quality", "supplements_current", "supplements_open",
  "why_fitzone", "why_coach", "extra_info", "experience_level", "extra_questions",
]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Pas de contrôle d'appelant : le jeton de fiche valide ci-dessous en tient lieu. Migration de clé seulement.
    const supabase = clientAdmin();

    const { token, data } = await req.json();
    if (!token || !data) {
      return new Response(
        JSON.stringify({ error: "Missing token or data" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Find client by token
    const { data: clients, error: clientError } = await supabase
      .from("clients")
      .select("id")
      .eq("token", token)
      .limit(1);

    if (clientError || !clients?.length) {
      return new Response(
        JSON.stringify({ error: "Token invalide" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const clientId = clients[0].id;

    // Seules les colonnes du questionnaire sont acceptées ; client_id vient de la base, jamais de la demande.
    const payload: Record<string, unknown> = { client_id: clientId };
    for (const [cle, valeur] of Object.entries(data as Record<string, unknown>)) {
      if (COLONNES.has(cle)) payload[cle] = valeur;
    }

    const { error: insertError } = await supabase
      .from("questionnaires")
      .insert(payload);

    if (insertError) {
      return new Response(
        JSON.stringify({ error: insertError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Statut « questionnaire reçu », sauf pour une cliente déjà active ou en pause (on ne la fait pas reculer).
    await supabase
      .from("clients")
      .update({ status: "questionnaire_done" })
      .eq("id", clientId)
      .not("status", "in", "(active,paused)");

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("submit-questionnaire error:", errMsg);
    return new Response(
      JSON.stringify({ error: errMsg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
