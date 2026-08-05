import type { ChampRevise } from "./champs";
import type { DateJeu } from "./temps";
import type { StatValeur } from "./stats";
import type { SectionPerso } from "./sections";

/** Identifiant d'un TypeDefinition. Les types sont des données, plus une liste figée :
 * l'utilisateur peut créer les siens (Religion, Créature…). */
export type TypeEntite = string;

export type NiveauLieu = "region" | "ville" | "lieu";

export const NIVEAUX_LIEU: NiveauLieu[] = ["region", "ville", "lieu"];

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

  epingle?: boolean; // favori, affiché en tête du Codex
  /** absent = [], pour ne pas nécessiter de migration des entités déjà créées */
  tags?: string[];
  /** redimensionnée avant stockage (lib/image.ts), JPEG en data URL */
  imageDataUrl?: string;

  notesEnVrac: string;
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

/** Repli d'affichage si un type n'est pas encore chargé : on montre l'identifiant capitalisé
 * plutôt que rien. Le vrai libellé vient de la table des types (useTypesEntite). */
export function labelTypeParDefaut(id: TypeEntite): string {
  if (!id) return "";
  return id.charAt(0).toUpperCase() + id.slice(1).replace(/_/g, " ");
}
