export type TypeAvertissement =
  | "mention_impossible"
  | "duree_voyage"
  | "distance_improbable"
  | "exploit_hors_stats"
  | "autre";

export interface Avertissement {
  cle: string; // clé stable identifiant le point précis (ex: `${sceneId}:${segmentOrdre}:${type}:${entiteId}`)
  type: TypeAvertissement;
  message: string;
  lienSceneId?: string;
  lienSegmentOrdre?: number;
}

/** Persistance des avertissements ignorés définitivement par l'utilisateur (§6.2). */
export interface AvertissementIgnore {
  cle: string;
  creeLe: string;
}
