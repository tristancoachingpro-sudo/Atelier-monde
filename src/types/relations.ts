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
}
