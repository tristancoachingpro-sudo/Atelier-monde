import type { TypeEntite } from "./entites";
import type { TypeChamp } from "./sections";

export type Orientation = "uni" | "bi";

export interface Relation {
  id: string;
  sourceId: string;
  cibleId: string;
  type: string;
  orientation: Orientation;
  note?: string;
  sceneId?: string;
  creeLe: string;
  /** si absent, la relation reste en texte libre (comportement historique) */
  typeDefId?: string;
  /** mêmes conventions de sérialisation que les champs de section (lib/valeursChamp.ts) */
  champs?: Record<string, string>;
}

export interface ChampTypeRelation {
  id: string;
  nom: string;
  typeChamp: TypeChamp;
  unite?: string;
  options?: string[];
}

/** Un type de relation défini par l'utilisateur (route commerciale, lien de vassalité…) :
 * permet d'accrocher des champs typés à une relation sans créer un type d'entité artificiel. */
export interface TypeRelationDefinition {
  id: string;
  nom: string;
  orientationParDefaut: Orientation;
  sAppliqueA: TypeEntite[];
  champs: ChampTypeRelation[];
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}
