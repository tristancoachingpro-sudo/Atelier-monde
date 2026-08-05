import type { ChampRevise } from "./champs";
import type { DateJeu } from "./temps";
import type { StatValeur } from "./stats";

export type TypeEntite =
  | "lieu"
  | "personnage"
  | "faction"
  | "religion"
  | "culture"
  | "pouvoir"
  | "objet"
  | "espece"
  | "axiome";

export type NiveauLieu = "galaxie" | "systeme" | "planete" | "region" | "ville" | "lieu";

export const NIVEAUX_LIEU: NiveauLieu[] = ["galaxie", "systeme", "planete", "region", "ville", "lieu"];

export interface ModificateurStat {
  statId: string;
  deltaPaliers: number;
}

export interface Entite {
  id: string;
  type: TypeEntite;
  nom: string;
  alias: string[];

  // lieux
  parentId?: string;
  niveau?: NiveauLieu;
  distances?: { versId: string; anneesLumiere: number }[];
  ambianceId?: string;
  calendrierId?: string; // planète seulement

  // non-lieux
  origineId?: string;
  dateApparition?: DateJeu;

  champs: Record<string, ChampRevise>;
  stats: Record<string, StatValeur>;
  modificateurs?: ModificateurStat[]; // objets uniquement (§5.7)

  epingle?: boolean; // favori, affiché en tête du Codex

  notesEnVrac: string;
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

export interface TemplateChamp {
  cle: string;
  label: string;
  repliable?: boolean;
  auto?: boolean; // calculé, non éditable (ex: habitants, utilisateurs)
}

export const TEMPLATES: Record<TypeEntite, TemplateChamp[]> = {
  lieu: [
    { cle: "description", label: "Description" },
    { cle: "conditions", label: "Conditions physiques" },
    { cle: "notes", label: "Notes" },
  ],
  personnage: [
    { cle: "origine", label: "Origine" },
    { cle: "espece", label: "Espèce" },
    { cle: "apparence", label: "Apparence" },
    { cle: "specialites", label: "Spécialités" },
    { cle: "affiliations", label: "Affiliations" },
    { cle: "relations_notes", label: "Relations (notes)" },
    { cle: "notes", label: "Notes" },
  ],
  faction: [
    { cle: "siege", label: "Siège" },
    { cle: "but_affiche", label: "But affiché" },
    { cle: "but_reel", label: "But réel", repliable: true },
    { cle: "membres_notables", label: "Membres notables" },
    { cle: "notes", label: "Notes" },
  ],
  religion: [
    { cle: "croyances", label: "Croyances et dogmes" },
    { cle: "clerge", label: "Clergé et hiérarchie" },
    { cle: "rites", label: "Rites et fêtes" },
    { cle: "lieux_saints", label: "Lieux saints" },
    { cle: "notes", label: "Notes" },
  ],
  culture: [
    { cle: "coutumes", label: "Coutumes et mœurs" },
    { cle: "langue", label: "Langue" },
    { cle: "arts", label: "Arts et traditions" },
    { cle: "peuples", label: "Peuples concernés" },
    { cle: "notes", label: "Notes" },
  ],
  pouvoir: [
    { cle: "description", label: "Description" },
    { cle: "axiome", label: "Axiome dont il découle" },
    { cle: "limites", label: "Limites" },
    { cle: "notes", label: "Notes" },
  ],
  objet: [
    { cle: "proprietes", label: "Propriétés" },
    { cle: "notes", label: "Notes" },
  ],
  espece: [
    { cle: "monde_origine", label: "Monde d'origine" },
    { cle: "physiologie", label: "Physiologie" },
    { cle: "duree_vie", label: "Durée de vie" },
    { cle: "notes", label: "Notes" },
  ],
  axiome: [
    { cle: "enonce", label: "Énoncé de la loi" },
    { cle: "consequences", label: "Conséquences" },
    { cle: "notes", label: "Notes" },
  ],
};

export const LABEL_TYPE: Record<TypeEntite, string> = {
  lieu: "Lieu",
  personnage: "Personnage",
  faction: "Faction",
  religion: "Religion",
  culture: "Culture",
  pouvoir: "Pouvoir",
  objet: "Objet",
  espece: "Espèce",
  axiome: "Axiome",
};
