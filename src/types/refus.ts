export type CauseRefus =
  | "etat_impossible"
  | "avant_apparition"
  | "double_presence"
  | "retroactif_impossible";

export interface LienCause {
  sceneId: string;
  segmentOrdre?: number;
  label: string;
}

export interface Refus {
  cause: CauseRefus;
  message: string;
  liens: LienCause[];
  /** champ fautif à ramener au premier plan : "date" | "lieu" | "presence" */
  champFautif: "date" | "lieu" | "presence";
  /** en cas de blocage rétroactif : toutes les scènes qui coincent */
  scenesConcernees?: LienCause[];
}
