export interface Univers {
  id: string; // toujours "univers" (singleton)
  physiqueRelativiste: boolean;
  theme: "sombre" | "clair";
  ambianceDefautId?: string;
  dernierExportLe?: string;
  derniereHorlogeUtiliseeId?: string;
}

export function universParDefaut(): Univers {
  return {
    id: "univers",
    physiqueRelativiste: false,
    theme: "sombre",
  };
}
