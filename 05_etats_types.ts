import type { TypeEntite } from "./entites";
import type { DateJeu } from "./temps";

export interface ModificateurEtat {
  statId: string;
  deltaPaliers: number;
}

export interface EtatDefinition {
  id: string;
  nom: string;
  symbole?: string;
  sAppliqueA: TypeEntite[];
  rendImpossible: boolean;
  propagationEnfants: boolean;
  propagationHabitants: boolean;
  definitif: boolean;
  annulePar: string[]; // ids d'EtatDefinition
  exclusifAvec: string[]; // ids d'EtatDefinition
  dureeParDefaut?: number; // en jours de l'horloge de la cible
  modificateurs: ModificateurEtat[];
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

export interface EtatApplique {
  id: string;
  etatDefId: string;
  cibleId: string;
  sceneId: string;
  segmentOrdre: number;
  dateDebut: DateJeu;
  dateFin?: DateJeu;
  note?: string;
  /** false si un état de la liste annulePar a été appliqué après */
  actif: boolean;
  creeLe: string;
}

/**
 * Ce qu'une entité sait, daté — même logique que les états : appliqué à une date, actif à
 * partir de cette date, consultable à n'importe quel instant via la fiche ("voir à une date").
 * Se déclare depuis une fiche (librement) ou depuis un segment de scène (alors ancré comme une
 * conséquence).
 */
export interface Connaissance {
  id: string;
  /** qui sait */
  titulaireId: string;
  /** ce qui est su, en clair : "la mort de Rhaenor", "l'existence de la Faille"… */
  sujet: string;
  depuis: DateJeu;
  sceneId?: string;
  segmentOrdre?: number;
  creeLe: string;
}
