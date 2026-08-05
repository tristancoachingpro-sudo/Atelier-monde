import type { TypeEntite } from "./entites";

export type TypeChamp =
  | "texte" // comportement actuel, valeur par défaut
  | "date" // DateJeu, dans le calendrier du lieu concerné
  | "nombre" // avec unité optionnelle
  | "choix" // liste de valeurs prédéfinies
  | "booleen"
  | "couleur"
  | "liste"; // liste de lignes libres (titres portés, marchandises…)

/**
 * Une section de fiche, définie par l'utilisateur.
 * Remplace les templates codés en dur : chaque type d'entité a ses propres sections,
 * et l'utilisateur peut en créer autant qu'il veut.
 */
export interface SectionDefinition {
  id: string;
  nom: string;
  /** types d'entités qui affichent cette section */
  sAppliqueA: TypeEntite[];
  ordre: number;
  /** repliée par défaut sur la fiche (ex : "but réel") */
  repliable: boolean;
  /** absent = "texte", pour ne rien casser sur l'existant */
  typeChamp?: TypeChamp;
  /** valeurs prédéfinies, pour "choix" */
  options?: string[];
  choixMultiple?: boolean;
  /** pour "nombre" */
  unite?: string;
  /** texte d'aide affiché en gris sous le libellé */
  aide?: string;
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

/** Section ajoutée à une seule entité, sans toucher au modèle de son type. */
export interface SectionPerso {
  id: string;
  nom: string;
  ordre: number;
}

/** Sections livrées au premier lancement, reprises des templates de la spécification (§3.5).
 * Elles sont créées en base : l'utilisateur peut les renommer, les réordonner ou les supprimer. */
export const SECTIONS_INITIALES: { nom: string; sAppliqueA: TypeEntite[]; repliable?: boolean }[] = [
  // Personnage
  { nom: "Origine", sAppliqueA: ["personnage"] },
  { nom: "Espèce", sAppliqueA: ["personnage"] },
  { nom: "Apparence", sAppliqueA: ["personnage"] },
  { nom: "Spécialités", sAppliqueA: ["personnage"] },
  { nom: "Affiliations", sAppliqueA: ["personnage"] },
  { nom: "Caractère", sAppliqueA: ["personnage"] },
  { nom: "Histoire", sAppliqueA: ["personnage"] },

  // Lieu
  { nom: "Description", sAppliqueA: ["lieu"] },
  { nom: "Conditions physiques", sAppliqueA: ["lieu"] },
  { nom: "Habitants notables", sAppliqueA: ["lieu"] },
  { nom: "Histoire du lieu", sAppliqueA: ["lieu"] },

  // Faction
  { nom: "Siège", sAppliqueA: ["faction"] },
  { nom: "But affiché", sAppliqueA: ["faction"] },
  { nom: "But réel", sAppliqueA: ["faction"], repliable: true },
  { nom: "Membres notables", sAppliqueA: ["faction"] },

  // Pouvoir
  { nom: "Description", sAppliqueA: ["pouvoir"] },
  { nom: "Axiome dont il découle", sAppliqueA: ["pouvoir"] },
  { nom: "Limites", sAppliqueA: ["pouvoir"] },

  // Objet
  { nom: "Propriétés", sAppliqueA: ["objet"] },
  { nom: "Provenance", sAppliqueA: ["objet"] },

  // Espèce
  { nom: "Monde d'origine", sAppliqueA: ["espece"] },
  { nom: "Physiologie", sAppliqueA: ["espece"] },
  { nom: "Durée de vie", sAppliqueA: ["espece"] },

  // Axiome
  { nom: "Énoncé de la loi", sAppliqueA: ["axiome"] },
  { nom: "Conséquences", sAppliqueA: ["axiome"] },

  // Commune à tout
  { nom: "Notes", sAppliqueA: ["personnage", "lieu", "faction", "pouvoir", "objet", "espece", "axiome"] },
];
