import type { ChampRevise } from "./champs";
import type { DateJeu } from "./temps";
import type { StatValeur } from "./stats";
import type { SectionPerso } from "./sections";

export type TypeEntite =
  | "lieu"
  | "personnage"
  | "faction"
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
  /** sections ajoutées à cette seule entité, en plus de celles de son type */
  sectionsPerso?: SectionPerso[];

  notesEnVrac: string;
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

export const LABEL_TYPE: Record<TypeEntite, string> = {
  lieu: "Lieu",
  personnage: "Personnage",
  faction: "Faction",
  pouvoir: "Pouvoir",
  objet: "Objet",
  espece: "Espèce",
  axiome: "Axiome",
};
