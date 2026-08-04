export interface MoisDef {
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
