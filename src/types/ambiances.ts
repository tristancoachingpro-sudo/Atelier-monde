export interface Ambiance {
  id: string;
  nom: string;
  imageDataUrl?: string; // fournie par l'utilisateur
  couleurFond: string;
  couleurTexte: string;
  couleurAccent: string;
  policeTitre: string;
  policeCorps: string;
  creeLe: string;
}

export const AMBIANCE_DEFAUT: Omit<Ambiance, "id" | "creeLe"> = {
  nom: "Par défaut",
  couleurFond: "#12121a",
  couleurTexte: "#e8e6df",
  couleurAccent: "#c9a86a",
  policeTitre: "Georgia, serif",
  policeCorps: "system-ui, sans-serif",
};
