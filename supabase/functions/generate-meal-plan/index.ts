import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { clientIA, erreurIA, ReponseCoupee, ReponseRefusee } from "../_shared/ia.ts";
import { clientAdmin, exigerCoach, Refus, reponseRefus } from "../_shared/securite.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Extrait le PREMIER objet JSON équilibré (gère les chaînes et échappements),
// pour ignorer tout texte parasite AVANT le "{" et APRÈS le "}" de fermeture
// (ex: le modèle ajoute un commentaire après le JSON → "non-whitespace after JSON").
// Retourne null si l'objet est incomplet (tronqué).
function extractFirstJSONObject(s: string): string | null {
  const start = s.indexOf("{");
  if (start < 0) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
    } else {
      if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}") { depth--; if (depth === 0) return s.substring(start, i + 1); }
    }
  }
  return null; // accolades non équilibrées (réponse tronquée)
}

function repairAndParseJSON(text: string): Record<string, unknown> {
  let s = text.trim();
  if (s.startsWith("```")) s = s.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");

  // Try direct parse
  try { return JSON.parse(s); } catch (_) { /* continue */ }

  // Isole le premier objet JSON équilibré (supprime préfixe/suffixe parasites)
  const balanced = extractFirstJSONObject(s);
  if (balanced) {
    try { return JSON.parse(balanced); } catch (_) { s = balanced; /* continue avec la version isolée */ }
  } else {
    // Pas d'objet complet → on garde du premier "{" à la dernière "}" pour la réparation
    const start = s.indexOf("{");
    const end = s.lastIndexOf("}");
    if (start >= 0 && end > start) s = s.substring(start, end + 1);
  }

  // Fix common issues
  s = s.replace(/,\s*([}\]])/g, "$1");
  s = s.replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":');
  s = s.replace(/:\s*'([^']*)'/g, ': "$1"');

  try { return JSON.parse(s); } catch (_) { /* continue */ }

  // Balance brackets
  let braces = 0, brackets = 0;
  for (const c of s) {
    if (c === "{") braces++; else if (c === "}") braces--;
    if (c === "[") brackets++; else if (c === "]") brackets--;
  }
  while (brackets > 0) { s += "]"; brackets--; }
  while (braces > 0) { s += "}"; braces--; }

  return JSON.parse(s);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Réservé aux coachs connectés, vérifié avant toute lecture de la demande et tout appel à l'IA.
    await exigerCoach(req, clientAdmin());

    const { config, clientProfile } = await req.json();
    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY not set");

    const mealsPerDay = config.meals_per_day || 4;
    const mealNames = config.meal_names || ["Petit-déjeuner", "Déjeuner", "Collation", "Dîner"];
    const dayNames: string[] = config.day_names || ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
    const kcal = config.kcal || 2000;
    const prot = config.prot || 150;
    const carb = config.carb || 200;
    const fat = config.fat || 70;
    const dietType = config.diet_type || "omnivore";
    const allergies = config.allergies || [];
    const prepTimeMax = config.prep_time_max || 30;
    const equipment: string[] = Array.isArray(config.equipment) ? config.equipment.filter(Boolean) : [];
    const preferences: string = (config.preferences || "").toString().trim();
    // Mode de composition des repas (choisi par le coach dans le builder) :
    // - useRecipes = true  → privilégie les recettes du coach, sinon assemble des aliments
    // - useRecipes = false → assemble UNIQUEMENT des aliments de la base (aucune recette)
    // - maxFoods = nombre d'aliments max dans le champ "alims" de chaque repas
    const useRecipes = config.use_recipes !== false;
    const maxFoods = Math.max(2, Math.min(12, Number(config.max_foods_per_meal) || 5));

    const foodDBFull: Array<{nom: string; kcal: number; prot: number; carb: number; fat: number}> = config.food_database || [];
    const foodDB = foodDBFull.slice(0, 200);
    const recipesDBFull: Array<{nom: string; type: string; items: Array<{nom: string; qte: number}>; kcal: number; prot: number}> = config.recipes || [];
    const recipesDB = useRecipes ? recipesDBFull.slice(0, 50) : [];

    const foodDBText = foodDB.length > 0
      ? `\n=== BASE DE DONNÉES ALIMENTS DU COACH (${foodDB.length}${foodDBFull.length > foodDB.length ? ' premiers sur ' + foodDBFull.length : ''} aliments) ===
Utilise EN PRIORITÉ ces aliments avec leurs valeurs nutritionnelles exactes :
${foodDB.map(f => `- ${f.nom}: ${f.kcal}kcal P:${f.prot}g G:${f.carb}g L:${f.fat}g /100g`).join("\n")}\n`
      : "";

    const recipesText = recipesDB.length > 0
      ? `\n=== RECETTES DU COACH (PRIORITAIRES — ${recipesDB.length} recettes) ===
⚠️ Tu DOIS utiliser ces recettes en PRIORITÉ dans le plan alimentaire. Pour chaque repas :
1. Cherche d'abord une recette existante qui correspond au type de repas et aux macros cibles
2. ADAPTE les quantités des ingrédients pour coller aux objectifs caloriques/macros du client
3. Vérifie que la recette respecte les allergies/exclusions — si un ingrédient est interdit, remplace-le ou choisis une autre recette
4. Ne crée une recette de zéro QUE si aucune recette existante ne convient
5. Quand tu utilises une recette, UTILISE SON NOM comme nom du repas (ex: "Porridge protéiné" au lieu de "Petit-déjeuner")
6. INCLUS les instructions de préparation de la recette dans le champ "instructions"
7. Si la recette a des instructions, copie-les. Sinon, rédige des instructions de préparation claires et concises.

${recipesDB.map(r => {
  const instr = (r as Record<string, unknown>).instr || "";
  return `- ${r.nom} (${r.type||'repas'}) [${r.kcal}kcal P:${r.prot}g G:${(r as Record<string, unknown>).carb||'?'}g L:${(r as Record<string, unknown>).fat||'?'}g]${instr ? '\n  Instructions: ' + instr : ''}\n  Ingrédients: ${r.items.map(i => `${i.nom} ${i.qte}g`).join(", ")}`;
}).join("\n")}\n`
      : "";

    const clientText = clientProfile
      ? `\n=== PROFIL CLIENT ===
Sexe: ${clientProfile.sex || "non précisé"}, Âge: ${clientProfile.age || "?"}, Poids: ${clientProfile.weight_kg || "?"}kg
Objectif: ${clientProfile.goal || "non précisé"}
${clientProfile.injuries ? "Problèmes de santé: " + clientProfile.injuries : ""}
${clientProfile.food_relationship ? "Relation à la nourriture: " + clientProfile.food_relationship : ""}\n`
      : "";

    // Cibles macro PAR CRÉNEAU (répartition égale, à hitter chaque jour pour ce slot)
    const perSlotKcal = Math.round(kcal / mealsPerDay);
    const perSlotProt = Math.round(prot / mealsPerDay);
    const perSlotCarb = Math.round(carb / mealsPerDay);
    const perSlotFat  = Math.round(fat  / mealsPerDay);
    const slotTargets = mealNames.map(n => `  • ${n} : ${perSlotKcal} kcal · P ${perSlotProt}g · G ${perSlotCarb}g · L ${perSlotFat}g`).join("\n");

    const exampleSlot = mealNames[0];
    const nbDays = dayNames.length;

    // Bloc "structure des repas" paramétré selon le mode choisi par le coach.
    const recipeOption = useRecipes
      ? `▸ OPTION A — RECETTE DU COACH (priorité) :
  Si une recette de la base ci-dessous correspond au type de créneau et aux macros cibles, REPRENDS-LA : son nom, ses ingrédients, ses instructions. Adapte uniquement les quantités pour atteindre les macros du créneau.

▸ OPTION B — REPAS SIMPLE STRUCTURÉ (si aucune recette ne convient) :`
      : `▸ REPAS SIMPLE STRUCTURÉ — composé UNIQUEMENT d'aliments de la base du coach (AUCUNE recette, on assemble des aliments bruts) :`;

    const introStructure = useRecipes
      ? `Chaque repas DOIT suivre l'UNE de ces deux structures, jamais autre chose :`
      : `Chaque repas est un assemblage simple d'aliments de la base, jamais une recette toute faite :`;

    const mealStructureText = `=== STRUCTURE DES REPAS (OBLIGATOIRE — SIMPLE ET GOÛTEUX) ===

${introStructure}

${recipeOption}
  Combine des aliments de la base en couvrant idéalement ces briques (dans la limite de ${maxFoods} aliments) :
    1. 1 source de PROTÉINES (poulet, poisson, œufs, viande maigre, tofu, fromage blanc 0%, skyr, whey…)
    2. 1 source de GLUCIDES (riz, pâtes, pommes de terre, patate douce, pain complet, flocons d'avoine, quinoa…)
    3. 1 source de FIBRES (légumes verts/colorés OU fruits selon le créneau — brocoli, épinards, courgette, tomate, salade, baies…)
    4. 1 source de LIPIDES (huile d'olive, amandes, noix, avocat, beurre d'amande, fromage gras…)
    + si la limite de ${maxFoods} le permet : 1 (max 2) CONDIMENT(S) de la base pour rehausser le goût (sauce tomate, crème fraîche, citron, moutarde, miel…), en qte modérée
    + 2 à 3 ÉPICES / HERBES dans les instructions (paprika, cumin, curry, herbes de Provence, ail, gingembre, basilic, persil, piment, poivre, thym, romarin…)
  ${maxFoods <= 3 ? `⚠️ Limite serrée (${maxFoods} aliments) : privilégie PROTÉINES + GLUCIDES + (FIBRES ou LIPIDES). Pas de condiment supplémentaire.` : ""}

⚠️ RÈGLES STRICTES sur les ingrédients d'un repas :
  • MAXIMUM ${maxFoods} entrées dans le champ "alims" — JAMAIS plus, c'est une règle DURE.
  • Toutes les entrées de "alims" DOIVENT venir de la BASE DE DONNÉES ALIMENTS DU COACH ci-dessous (incluant condiments et sauces)
  • Les ÉPICES SÈCHES / HERBES (paprika, cumin, persil, sel, poivre, herbes…) NE VONT PAS dans "alims" — uniquement dans "instructions" (macros négligeables)
  • Aucun ingrédient inventé. Aucun ingrédient hors base.

Objectif : un repas avec peu d'aliments (≤ ${maxFoods}), équilibré, goûteux grâce aux épices et condiments, simple et rapide à préparer.`;

    const prompt = `Tu es un nutritionniste du sport expert. Génère un plan alimentaire de ${nbDays} jour${nbDays > 1 ? "s" : ""} (un objet par jour dans "jours", exactement ${nbDays}) en JSON STRICT.

╔══════════════════════════════════════════════════════════════════╗
║  CONTRAINTE STRUCTURELLE PRIORITAIRE — À RESPECTER AVANT TOUT    ║
╚══════════════════════════════════════════════════════════════════╝

Le plan est STRUCTURÉ PAR CRÉNEAU FIXE. Pour CHAQUE créneau, les apports nutritionnels (kcal, P, G, L) sont CONSTANTS d'un jour à l'autre. Seuls les PLATS varient entre les jours. C'est une règle DURE, prioritaire sur toute notion de "variété".

🎯 CIBLES FIXES PAR CRÉNEAU (à atteindre ±5% CHAQUE JOUR) :
${slotTargets}

EXEMPLE DE CE QUE TU DOIS PRODUIRE pour le créneau « ${exampleSlot} » sur 3 jours (cible ${perSlotKcal} kcal · P ${perSlotProt}g · G ${perSlotCarb}g · L ${perSlotFat}g) :
  ✓ Lundi    — Porridge avoine-myrtilles → ${perSlotKcal} kcal · P ${perSlotProt}g · G ${perSlotCarb}g · L ${perSlotFat}g
  ✓ Mardi    — Œufs brouillés + pain    → ${perSlotKcal} kcal · P ${perSlotProt}g · G ${perSlotCarb}g · L ${perSlotFat}g   ← MÊMES MACROS, plat différent
  ✓ Mercredi — Yaourt grec + granola    → ${perSlotKcal} kcal · P ${perSlotProt}g · G ${perSlotCarb}g · L ${perSlotFat}g   ← MÊMES MACROS, plat différent

CONTRE-EXEMPLE INTERDIT (ce que tu fais souvent par défaut, NE FAIS PAS) :
  ✗ Lundi    — Porridge      → 581 kcal · P 35 · G 80 · L 14
  ✗ Mardi    — Œufs brouillés → 496 kcal · P 36 · G 40 · L 19   ← MACROS DIFFÉRENTES = INTERDIT
  ✗ Mercredi — Yaourt grec    → 371 kcal · P 32 · G 49 · L 5    ← MACROS DIFFÉRENTES = INTERDIT

COMMENT atteindre les cibles : tu CALIBRES les quantités (champ "qte" en grammes) des ingrédients. Si la portion "normale" d'un porridge donne 450 kcal mais que la cible est ${perSlotKcal}, tu AJUSTES la qte des flocons / ajoutes des amandes / de la whey jusqu'à arriver précisément à la cible. Ne te contente jamais d'une portion "standard" — tu dimensionnes chaque plat pour qu'il TOUCHE les cibles du créneau.

VÉRIFIE AVANT DE RETOURNER : pour chaque créneau, additionne les macros de chaque jour à partir des "qte" × valeurs /100g, et confirme qu'elles sont quasi-identiques (±5%). Si l'écart dépasse 5%, REVOIS LES QUANTITÉS.

${clientText}
=== OBJECTIFS NUTRITIONNELS GLOBAUX ===
- Calories: ${kcal} kcal/jour (= ${mealsPerDay} × ${perSlotKcal} kcal)
- Protéines: ${prot}g/jour · Glucides: ${carb}g/jour · Lipides: ${fat}g/jour
- Repas par jour: ${mealsPerDay} (${mealNames.join(", ")})
- Régime: ${dietType}
${allergies.length ? "- Allergies/Exclusions: " + allergies.join(", ") : ""}
- Temps de préparation max: ${prepTimeMax} minutes
${equipment.length ? "- Matériel de cuisine disponible : " + equipment.join(", ") + " (n'utilise QUE des techniques compatibles avec ce matériel)" : ""}
${preferences ? "- Préférences du client : " + preferences : ""}

${mealStructureText}
${foodDBText}${recipesText}
=== FORMAT JSON REQUIS ===
{
  "jours": [
    {
      "nom": "Lundi",
      "repas": [
        {
          "nom": "Poulet riz brocoli sauce tomate",
          "slot": "Déjeuner",
          "instructions": "1. Cuire le poulet à la poêle avec un filet d'huile d'olive 7-8 min de chaque côté, assaisonner avec du paprika, du cumin et un peu d'ail. 2. Cuire le riz selon les indications. 3. Faire revenir le brocoli à la poêle 5 min, ajouter une pincée de thym. 4. Servir le tout nappé d'une cuillerée de sauce tomate.",
          "alims": [
            {"nom": "Blanc de poulet", "qte": 130, "kcal": 110, "prot": 23, "carb": 0, "fat": 1.5, "source": "coach_db", "from_db": true},
            {"nom": "Riz blanc", "qte": 60, "kcal": 350, "prot": 7, "carb": 78, "fat": 0.5, "source": "coach_db", "from_db": true},
            {"nom": "Brocoli", "qte": 150, "kcal": 35, "prot": 2.8, "carb": 7, "fat": 0.4, "source": "coach_db", "from_db": true},
            {"nom": "Huile d'olive", "qte": 8, "kcal": 900, "prot": 0, "carb": 0, "fat": 100, "source": "coach_db", "from_db": true},
            {"nom": "Sauce tomate", "qte": 40, "kcal": 35, "prot": 1.5, "carb": 6, "fat": 0.3, "source": "coach_db", "from_db": true}
          ]
        }
      ]
    }
  ]
}

RÈGLES IMPORTANTES :
1. Retourne UNIQUEMENT du JSON valide, rien d'autre
2. Les valeurs kcal/prot/carb/fat sont pour 100g de l'aliment
3. "qte" est la quantité en grammes à consommer
4. Utilise "from_db": true si l'aliment vient de la base du coach, false sinon
5. ⚠️ RÈGLE PRIORITAIRE : MACROS PAR CRÉNEAU IDENTIQUES CHAQUE JOUR (cf. encadré CONTRAINTE STRUCTURELLE en début de prompt). Tolérance ±5% par macro. Si ta première version donne des écarts >5%, AJUSTE les quantités avant de retourner le JSON.
6. Varie UNIQUEMENT les PLATS / INGRÉDIENTS entre les jours — JAMAIS les macros par créneau. Variété = nouveau plat, pas nouveaux apports.
7. Respecte strictement les allergies/exclusions
8. Les noms des jours: ${dayNames.join(", ")}
9. Le champ "slot" indique le créneau horaire (${mealNames.join(", ")}). Le champ "nom" est le NOM DE LA RECETTE (ex: "Bowl protéiné", "Poulet grillé légumes rôtis", "Salade César"). Ne mets JAMAIS "Petit-déjeuner" ou "Déjeuner" comme nom — donne un vrai nom de plat.
10. ⚠️ "instructions" est OBLIGATOIRE pour CHAQUE repas, sans exception. Rédige les étapes de préparation prêtes à l'emploi pour le client, même pour un assemblage simple.
   ⚠️ JAMAIS DE QUANTITÉS dans les instructions (ni g, ni ml, ni cl, ni cuillères, ni "une portion de", ni "150ml d'eau" — pas même pour les liquides de cuisson) — les quantités sont gérées séparément dans le champ "alims" et seront ajustées automatiquement par le système. Pour les liquides de cuisson, dis "couvrir d'eau", "verser un peu de lait" ou "ajouter de l'eau jusqu'à recouvrir", jamais avec un volume. Dans les instructions, utilise des références GÉNÉRIQUES :
   ✓ "Verser le yaourt grec dans un bol"
   ✗ "Verser 200g de yaourt grec dans un bol"
   ✓ "Cuire le poulet à la poêle 6-8 min de chaque côté"
   ✗ "Cuire 100g de poulet à la poêle 6-8 min"
   Ex bowl yaourt-fruits : "1. Verser le yaourt grec dans un bol. 2. Garnir avec les fruits coupés. 3. Saupoudrer d'amandes effilées et arroser d'un filet de miel."
   Ex repas viande/légumes : "1. Cuire le poulet à la poêle avec un filet d'huile 6-8 min de chaque côté. 2. Cuire le riz selon les indications du paquet. 3. Faire revenir les légumes à la poêle 5 min. 4. Servir."
   Concentre-toi sur les TECHNIQUES (faire revenir, cuire, mélanger, dresser…) et les TEMPS, pas sur les quantités.
11. ${useRecipes ? "Si tu utilises une recette du coach, reprends son nom exact et ses instructions." : "AUCUNE recette : chaque repas est un assemblage d'aliments bruts de la base. Donne quand même un nom de plat appétissant."}
12. MAXIMUM ${maxFoods} aliments par repas dans "alims". C'est une limite STRICTE à ne jamais dépasser.
Le champ "from_db" indique si l'aliment vient de la base du coach (true) ou est ajouté par l'IA (false).`;

    const client = clientIA(apiKey);

    // Stream from Claude (avoids SDK timeout) but collect all text server-side
    let fullText = "";
    const stream = client.messages.stream({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 20000,
      messages: [{ role: "user", content: prompt }],
    });
    let stopReason: string | null = null;
    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        fullText += event.delta.text;
      } else if (event.type === "message_delta") {
        stopReason = event.delta.stop_reason ?? stopReason;
      }
    }
    // Réponse coupée ou refusée : on le dit, au lieu de « réparer » un plan incomplet.
    if (stopReason === "max_tokens") throw new ReponseCoupee();
    if (stopReason === "refusal") throw new ReponseRefusee();

    // Server-side JSON repair
    const plan = repairAndParseJSON(fullText);

    // Normalise field names
    if (plan.jours && Array.isArray(plan.jours)) {
      for (const jour of plan.jours as Array<Record<string, unknown>>) {
        for (const repas of ((jour.repas || []) as Array<Record<string, unknown>>)) {
          if (!repas.alims || !Array.isArray(repas.alims) || (repas.alims as unknown[]).length === 0) {
            repas.alims = repas.aliments || repas.ingredients || repas.foods || repas.items || [];
          }
          delete repas.aliments; delete repas.ingredients; delete repas.foods; delete repas.items;
        }
      }
    }

    // FORCE CALIBRATION par créneau : scale chaque repas pour atteindre exactement perSlotKcal
    // (le prompt ne suffit pas à garantir l'identité des macros par slot ; on le force ici).
    // On scale les "qte" par un facteur = perSlotKcal / kcal_actuel du repas.
    // Conséquence : kcal par créneau identique chaque jour ; P/G/L suivent la composition du plat.
    function mealKcal(meal: Record<string, unknown>): number {
      let k = 0;
      const alims = (meal.alims || []) as Array<Record<string, unknown>>;
      for (const a of alims) {
        const q = (Number(a.qte) || 100) / 100;
        k += (Number(a.kcal) || 0) * q;
      }
      return k;
    }
    if (plan.jours && Array.isArray(plan.jours)) {
      for (const jour of plan.jours as Array<Record<string, unknown>>) {
        for (const repas of ((jour.repas || []) as Array<Record<string, unknown>>)) {
          const current = mealKcal(repas);
          if (current <= 0) continue;
          const factor = perSlotKcal / current;
          // garde-fou : on ne scale pas au-delà de [0.5×, 2×] (sinon le plat devient absurde)
          if (factor < 0.5 || factor > 2) continue;
          for (const a of (repas.alims as Array<Record<string, unknown>>)) {
            const qte = Number(a.qte) || 100;
            a.qte = Math.round(qte * factor * 10) / 10; // arrondi 0,1 g
          }
        }
      }
    }

    return new Response(JSON.stringify(plan), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err: unknown) {
    if (err instanceof Refus) return reponseRefus(err);
    console.error("generate-meal-plan error:", err instanceof Error ? err.message : String(err));
    const e = erreurIA(err);
    return new Response(
      JSON.stringify({ error: e.message, truncated: e.truncated || undefined }),
      { status: e.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
