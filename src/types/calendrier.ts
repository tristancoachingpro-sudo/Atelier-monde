export interface MoisDef {
  nom: string;
  longueur: number;
}

export interface SaisonDef {
  nom: string;
  longueur: number;
}

export interface Calendrier {
  id: string;
  planeteId: string;
  nomEre?: string; // "An", "Cycle"...
  joursParAn: number;
  heuresParJour: number;
  mois?: MoisDef[];
  /** partition indépendante de l'année, en jours ; les mois et les saisons n'ont pas à s'aligner */
  saisons?: SaisonDef[];
  /** cycle des jours de la semaine, dans l'ordre ; se répète en continu d'une année sur l'autre */
  nomsJours?: string[];
  creeLe: string;
}

export function calendrierParDefaut(planeteId: string): Omit<Calendrier, "id" | "creeLe"> {
  return {
    planeteId,
    nomEre: "An",
    joursParAn: 480,
    heuresParJour: 24,
  };
}
