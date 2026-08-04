/**
 * Les types d'entités ne sont plus codés en dur : ce sont des données.
 * L'utilisateur peut créer « Religion », « Créature », « Vaisseau »… et chaque type reste
 * fortement spécialisé, puisque sections, stats et états ciblent les types.
 */
export interface TypeDefinition {
  id: string;
  nom: string;
  symbole?: string;
  /** true pour « lieu » : porte l'arbre spatial, les calendriers, la carte. Non supprimable. */
  systeme: boolean;
  ordre: number;
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

/** Identifiant du type système qui porte la hiérarchie spatiale. */
export const TYPE_LIEU = "lieu";

/** Types livrés au premier lancement. Les ids reprennent ceux de la version précédente,
 * pour que les entités déjà créées gardent leur type sans migration. */
export const TYPES_INITIAUX: { id: string; nom: string; symbole: string; systeme?: boolean }[] = [
  { id: "personnage", nom: "Personnage", symbole: "👤" },
  { id: "lieu", nom: "Lieu", symbole: "📍", systeme: true },
  { id: "faction", nom: "Faction", symbole: "⚔" },
  { id: "pouvoir", nom: "Pouvoir", symbole: "✦" },
  { id: "objet", nom: "Objet", symbole: "◈" },
  { id: "espece", nom: "Espèce", symbole: "🧬" },
  { id: "axiome", nom: "Axiome", symbole: "§" },
];

/** Transforme un nom libre en identifiant stable et lisible. */
export function slugifier(nom: string): string {
  const base = nom
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base || `type_${Math.random().toString(36).slice(2, 8)}`;
}
