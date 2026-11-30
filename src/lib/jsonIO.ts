/** Export an item as a downloadable JSON file */

/** Contenu importé depuis un fichier JSON (cours, exercice ou quiz exporté, ou rédigé à la main). Tous les champs sont facultatifs : le fichier n'est jamais de confiance. */
export interface ImportedContent {
  _type?: string;
  id?: string | number;
  title?: string;
  description?: string;
  course_id?: string | number;
  folder_id?: string | number;
  time_limit_minutes?: number;
  time_limit?: number;
  min_score_percent?: number;
  difficulty_level?: string;
  type?: string;
  level?: string;
  grading_type?: "auto" | "ai" | "manual";
  max_attempts?: number;
  status?: "published" | "draft" | "archived";
  estimated_time?: number;
  subject?: string;
  thumbnail_url?: string;
  content_json?: unknown;
  [key: string]: unknown;
}
export function exportAsJSON(data: object, type: string, title: string) {
  const payload = { _type: type, _version: "1", _exported_at: new Date().toISOString(), ...data };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${type}_${title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Numéro (à partir de 1) de la ligne qui contient le caractère n° `index`. */
function lineAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text[i] === "\n") line += 1;
  return line;
}

/** Début de la ligne qui contient le caractère n° `index`, raccourci pour tenir dans un message. */
function excerptAt(text: string, index: number): string {
  const start = text.lastIndexOf("\n", index - 1) + 1;
  const end = text.indexOf("\n", index);
  const line = text.slice(start, end === -1 ? undefined : end).trim();
  return line.length > 70 ? `${line.slice(0, 70)}…` : line;
}

const BACKSLASH_TIP = "Dans un fichier JSON, chaque antislash du LaTeX doit être doublé : écris \\\\sqrt{2} (et non \\sqrt{2}), \\\\frac{1}{2} (et non \\frac{1}{2}).";

/**
 * Lit le texte d'un fichier JSON d'import (cours, exercice ou quiz) et dit PRÉCISÉMENT ce qui ne va pas : ligne, cause probable.
 * Les erreurs de rédaction à la main les plus courantes sont l'antislash LaTeX non doublé, une virgule en trop et un fichier qui
 * n'est pas un objet.
 */
export function parseImportedJson(raw: string): ImportedContent {
  const text = raw.replace(/^﻿/, "");

  // Antislash mal écrit : une séquence que JSON n'accepte pas (\sqrt, \left, \pi…), ou une valide mais qui change le sens
  // (\frac lu comme saut de page + « rac », \times comme tabulation + « imes »).
  let invalidEscapeAt = -1;
  let silentEscapeAt = -1;
  const escapes = /\\(?:["\\/]|u[0-9a-fA-F]{4}|([bfnrt])|([\s\S]))/g;
  for (let m = escapes.exec(text); m; m = escapes.exec(text)) {
    if (m[2] !== undefined && invalidEscapeAt === -1) invalidEscapeAt = m.index;
    if (m[1] && m[1] !== "n" && silentEscapeAt === -1 && /^[a-zA-Z]{2,}/.test(text.slice(m.index + 2, m.index + 8))) silentEscapeAt = m.index;
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const pos = /position (\d+)/.exec(message);
    const lineCol = /line (\d+) column (\d+)/.exec(message);
    const at = pos ? Number(pos[1]) : invalidEscapeAt;
    const line = lineCol ? Number(lineCol[1]) : at >= 0 ? lineAt(text, at) : null;
    const where = line ? ` (ligne ${line}${at >= 0 ? ` : « ${excerptAt(text, at)} »` : ""})` : "";
    if (invalidEscapeAt !== -1) {
      throw new Error(`Fichier JSON invalide${where || ` (ligne ${lineAt(text, invalidEscapeAt)} : « ${excerptAt(text, invalidEscapeAt)} »)`}. ${BACKSLASH_TIP}`);
    }
    throw new Error(`Fichier JSON invalide${where}. Cherche une virgule en trop ou manquante, un guillemet oublié, ou un « , » juste avant un « ] » ou un « } ».`);
  }

  // Seulement pour un fichier écrit à la main (`_format: "source"`) : un export Educalcul peut contenir de vraies tabulations.
  const handWritten = typeof data === "object" && data !== null && (data as { _format?: unknown })._format === "source";
  if (handWritten && silentEscapeAt !== -1) {
    throw new Error(
      `Antislash non doublé à la ligne ${lineAt(text, silentEscapeAt)} (« ${excerptAt(text, silentEscapeAt)} ») : JSON le lit comme une tabulation ou un saut de page et le LaTeX serait cassé. ${BACKSLASH_TIP}`,
    );
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new Error("Le fichier doit contenir un objet { … } avec \"title\", \"level\" et \"content_json\" (voir le modèle téléchargeable), pas une simple liste.");
  }
  if (!Array.isArray((data as ImportedContent).content_json)) {
    throw new Error("Le fichier n'a pas de \"content_json\" (la liste des questions, ou des chapitres pour un cours) : voir le modèle téléchargeable.");
  }
  return data as ImportedContent;
}

/** Début du message quand un fichier ne contient aucune question, aucun chapitre : on n'ouvre pas d'éditeur sur du vide. */
export const NO_CONTENT_IMPORTED = "Rien à importer : le fichier ne contient aucune question exploitable.";

/**
 * Un import crée TOUJOURS un nouveau contenu. Un fichier tiré d'un export porte l'identifiant de l'original : on l'ignore, et on le dit,
 * pour que personne ne croie remplacer l'original (ou ne s'étonne qu'il soit resté intact).
 */
export function importIdNotice(id: unknown, kind: "exercice" | "quiz" | "cours"): string[] {
  if (id === undefined || id === null || id === "") return [];
  const nouveau = kind === "exercice" ? "NOUVEL" : "NOUVEAU";
  return [`Ce fichier porte l'identifiant n°${String(id)} d'un ${kind} existant : il sera enregistré comme un ${nouveau} ${kind}, l'original n'est pas modifié.`];
}

/** Read a JSON file from an <input type="file"> change event and return parsed data */
export function importFromJSONFile(file: File): Promise<ImportedContent> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        resolve(parseImportedJson(String(e.target?.result ?? "")));
      } catch (error) {
        reject(error instanceof Error ? error : new Error("Fichier JSON invalide"));
      }
    };
    reader.onerror = () => reject(new Error("Erreur de lecture du fichier"));
    reader.readAsText(file);
  });
}
