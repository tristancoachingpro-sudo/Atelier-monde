import type { DateJeu } from "./temps";

export interface PointDeSync {
  id: string;
  horlogeA: string; // calendrierId / planeteId
  dateA: DateJeu;
  horlogeB: string;
  dateB: DateJeu;
  sceneId: string;
  entiteId: string;
  creeLe: string;
}
