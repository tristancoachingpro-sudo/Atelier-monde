export interface Univers {
  id: string; // toujours "univers" (singleton)
  physiqueRelativiste: boolean;
  theme: "sombre" | "clair";
  ambianceDefautId?: string;
  dernierExportLe?: string;
  derniereHorlogeUtiliseeId?: string;
  loreMonde?: string; // nature d'Eirval, ses lois, ses cultures — texte de fond quasi permanent
}

export function universParDefaut(): Univers {
  return {
    id: "univers",
    physiqueRelativiste: false,
    theme: "sombre",
  };
}
