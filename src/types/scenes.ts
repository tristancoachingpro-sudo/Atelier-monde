import type { DateJeu } from "./temps";

export type RolePresence = "present" | "mentionne";

export interface Presence {
  entiteId: string;
  role: RolePresence;
}

export interface Segment {
  ordre: number;
  lieuId?: string;
  date?: DateJeu;
  texte: string;
  presences: Presence[];
}

export interface Scene {
  id: string;
  titre: string;
  arcId?: string;
  ordreDansArc?: number;
  segments: Segment[];
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

/** Brouillon calculé : au moins un segment sans lieu ou sans date. */
export function estBrouillon(scene: Scene): boolean {
  if (scene.segments.length === 0) return true;
  return scene.segments.some((s) => !s.lieuId || !s.date);
}

export function motsDeScene(scene: Scene): number {
  return scene.segments.reduce((acc, s) => acc + (s.texte.trim() ? s.texte.trim().split(/\s+/).length : 0), 0);
}

export interface Arc {
  id: string;
  titre: string;
  description?: string;
  scenesOrdonnees: string[];
  statut: "en cours" | "clos";
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}
