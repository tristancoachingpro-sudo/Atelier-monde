import type { Entite, NiveauLieu } from "@/types/entites";
import { NIVEAUX_LIEU } from "@/types/entites";

export interface NoeudPositionne {
  entite: Entite;
  x: number;
  y: number;
  profondeur: number;
}

const ESPACE_X = 90;
const ESPACE_Y = 110;

/** Layout tidy-tree simple : chaque feuille reçoit une colonne, un parent est centré sur ses enfants. */
export function calculerLayout(lieux: Entite[]): NoeudPositionne[] {
  const idsConnus = new Set(lieux.map((l) => l.id));
  const enfantsDe = new Map<string | undefined, Entite[]>();
  for (const l of lieux) {
    const cle = l.parentId && idsConnus.has(l.parentId) ? l.parentId : undefined;
    enfantsDe.set(cle, [...(enfantsDe.get(cle) ?? []), l]);
  }

  const resultat = new Map<string, NoeudPositionne>();
  let prochaineColonne = 0;

  function placer(id: string | undefined, profondeur: number): number {
    const enfants = enfantsDe.get(id) ?? [];
    if (enfants.length === 0) return -1;

    const xEnfants: number[] = [];
    for (const enfant of enfants) {
      const xSousArbre = placer(enfant.id, profondeur + 1);
      const x = xSousArbre >= 0 ? xSousArbre : prochaineColonne++ * ESPACE_X;
      resultat.set(enfant.id, { entite: enfant, x, y: profondeur * ESPACE_Y + ESPACE_Y, profondeur: profondeur + 1 });
      xEnfants.push(x);
    }
    return xEnfants.reduce((a, b) => a + b, 0) / xEnfants.length;
  }

  placer(undefined, -1);
  return [...resultat.values()];
}

export function tailleNoeud(niveau: NiveauLieu | undefined): number {
  const idx = NIVEAUX_LIEU.indexOf(niveau ?? "lieu");
  return 10 - idx * 1.2;
}
