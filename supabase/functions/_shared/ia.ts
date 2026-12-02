// Outils communs aux fonctions IA : client Anthropic, réglage de l'effort,
// et traduction des erreurs en messages compréhensibles pour le coach ou la cliente.
import Anthropic from "npm:@anthropic-ai/sdk@0.39.0";

// Modèles en service. Jamais de suffixe de date sur les identifiants.
export const MODELE_RAPIDE = "claude-haiku-5-5"; // phrases courtes, coût minimal
export const MODELE_STANDARD = "claude-sonnet-5-5"; // analyse, génération, vision

// Une seule relance automatique (le SDK en fait 2 par défaut) : chaque relance
// rallonge l'attente et rapproche de la limite de 150 s des fonctions Supabase.
export function clientIA(apiKey: string): Anthropic {
  return new Anthropic({ apiKey, maxRetries: 1 });
}

// `output_config.effort` règle la profondeur de réflexion du modèle.
// Le SDK installé (0.39.0) ne connaît pas encore ce champ dans ses types,
// mais il transmet le corps de la requête tel quel : d'où la conversion.
export type Effort = "low" | "medium" | "high";
// deno-lint-ignore no-explicit-any
export function avecEffort<T extends Record<string, unknown>>(params: T, effort: Effort): any {
  return { ...params, output_config: { effort } };
}

// Réponse coupée parce que max_tokens est atteint : jamais présentée comme complète.
export class ReponseCoupee extends Error {
  constructor() {
    super("La réponse de l'IA a été coupée avant la fin (trop longue). Réessaie avec moins de jours ou moins de séances.");
  }
}

// Erreur → { status, message en français }. Les erreurs Anthropic ne remontent plus brutes, en anglais.
export function erreurIA(err: unknown): { status: number; message: string; truncated?: boolean } {
  if (err instanceof ReponseCoupee) return { status: 502, message: err.message, truncated: true };
  if (err instanceof ReponseRefusee) return { status: 502, message: err.message };
  if (err instanceof Anthropic.RateLimitError) {
    return { status: 429, message: "L'IA reçoit trop de demandes en ce moment. Réessaie dans une minute." };
  }
  if (err instanceof Anthropic.APIConnectionTimeoutError) {
    return { status: 504, message: "L'IA a mis trop de temps à répondre. Réessaie." };
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return { status: 503, message: "Impossible de joindre l'IA (connexion). Réessaie dans un instant." };
  }
  if (err instanceof Anthropic.APIError) {
    const s = err.status ?? 500;
    if (s === 529 || s === 503 || s >= 500) {
      return { status: 503, message: "L'IA est surchargée en ce moment. Réessaie dans une minute." };
    }
    if (s === 401 || s === 403) {
      return { status: 500, message: "Clé de l'IA refusée : la vérifier dans les réglages Supabase." };
    }
    if (s === 404) {
      return { status: 500, message: "Modèle d'IA introuvable : la fonction doit être mise à jour." };
    }
    return { status: 500, message: `Demande refusée par l'IA (${s}).` };
  }
  if (err instanceof SyntaxError) {
    return { status: 502, message: "Réponse de l'IA illisible. Réessaie." };
  }
  return { status: 500, message: err instanceof Error ? err.message : "Erreur inconnue" };
}

// Réponse refusée par les filtres de sûreté du modèle.
export class ReponseRefusee extends Error {
  constructor() {
    super("L'IA a refusé de traiter cette demande. Reformule ou essaie une autre photo.");
  }
}

// Texte d'une réponse complète. Lève une erreur si la réponse est coupée, refusée ou vide.
export function texteReponse(message: { stop_reason: string | null; content: Array<{ type: string }> }): string {
  if (message.stop_reason === "max_tokens") throw new ReponseCoupee();
  if (message.stop_reason === "refusal") throw new ReponseRefusee();
  const texte = message.content
    .filter((b) => b.type === "text")
    .map((b) => (b as unknown as { text: string }).text)
    .join("\n")
    .trim();
  if (!texte) throw new Error("Réponse vide de l'IA. Réessaie.");
  return texte;
}

// JSON renvoyé par le modèle, avec ou sans bloc ```json.
export function jsonReponse<T = unknown>(texte: string): T {
  let s = texte.trim();
  if (s.startsWith("```")) s = s.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  return JSON.parse(s) as T;
}
