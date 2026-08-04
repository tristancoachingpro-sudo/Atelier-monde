import type { TypeEntite } from "./entites";

export interface UniteAffichage {
  nom: string;
  /** Nombre d'unités de base pour 1 unité d'affichage. */
  facteur: number;
}

export interface Palier {
  id: string;
  ordre: number;
  nom: string;
  min: number;
  max: number;
  description?: string;
}

export interface StatDefinition {
  id: string;
  nom: string;
  categorie?: string;
  sAppliqueA: TypeEntite[];
  quantifiee: boolean;
  uniteBase?: string;
  unitesAffichage?: UniteAffichage[];
  paliers: Palier[];
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

export interface StatValeur {
  statId: string;
  palierId?: string;
  valeur?: number;
}

/** Trouve le palier contenant la valeur, s'il existe. */
export function palierPourValeur(def: StatDefinition, valeur: number): Palier | undefined {
  return def.paliers.find((p) => valeur >= p.min && valeur <= p.max);
}

/** Milieu de la tranche d'un palier. */
export function milieuPalier(p: Palier): number {
  return (p.min + p.max) / 2;
}

/** Valeur effective (numérique) d'une StatValeur : la valeur saisie, ou le milieu du palier choisi. */
export function valeurEffective(def: StatDefinition, sv: StatValeur | undefined): number | undefined {
  if (!sv) return undefined;
  if (sv.valeur !== undefined) return sv.valeur;
  if (sv.palierId) {
    const p = def.paliers.find((pp) => pp.id === sv.palierId);
    if (p) return milieuPalier(p);
  }
  return undefined;
}

/** Choisit la plus grande unité d'affichage où la valeur reste >= 1. */
export function formaterValeur(def: StatDefinition, valeurBase: number): string {
  const unites = def.unitesAffichage ?? [];
  if (unites.length === 0) return `${arrondi(valeurBase)}${def.uniteBase ? " " + def.uniteBase : ""}`;

  const candidats = [...unites].sort((a, b) => b.facteur - a.facteur);
  for (const u of candidats) {
    const v = valeurBase / u.facteur;
    if (Math.abs(v) >= 1) return `${arrondi(v)} ${u.nom}`;
  }
  const plusPetite = candidats[candidats.length - 1];
  return `${arrondi(valeurBase / plusPetite.facteur)} ${plusPetite.nom}`;
}

function arrondi(v: number): string {
  const r = Math.round(v * 1000) / 1000;
  return r.toLocaleString("fr-FR", { maximumFractionDigits: 3 });
}

/** Valide que les paliers sont contigus, sans trou ni chevauchement, ordonnés. */
export function validerPaliers(paliers: Palier[]): string | null {
  const tries = [...paliers].sort((a, b) => a.ordre - b.ordre);
  for (let i = 0; i < tries.length; i++) {
    const p = tries[i];
    if (p.min >= p.max) return `Le palier "${p.nom}" a un minimum >= maximum.`;
    if (i > 0) {
      const prev = tries[i - 1];
      if (p.min !== prev.max) {
        return `Le palier "${p.nom}" ne se raccorde pas au palier précédent "${prev.nom}" (${prev.max} != ${p.min}).`;
      }
    }
  }
  return null;
}
