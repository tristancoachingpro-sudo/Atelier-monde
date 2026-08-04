import type { DateJeu } from "./temps";
import { comparerDates } from "./temps";

/** Mécanisme de révisions datées : une entité reste unique, ses champs évoluent. */
export interface Revision {
  texte: string;
  /** absent = "depuis toujours" */
  depuisDate?: DateJeu;
}

export interface ChampRevise {
  revisions: Revision[];
}

export function champVide(): ChampRevise {
  return { revisions: [] };
}

export function champSimple(texte: string): ChampRevise {
  return texte ? { revisions: [{ texte }] } : { revisions: [] };
}

/** Renvoie le texte du champ tel qu'il était à la date D (dernière révision si D omis = Maintenant). */
export function texteAuDate(champ: ChampRevise | undefined, d?: DateJeu): string {
  if (!champ || champ.revisions.length === 0) return "";
  const sansDate = champ.revisions.filter((r) => !r.depuisDate);
  const avecDate = champ.revisions
    .filter((r) => !!r.depuisDate)
    .sort((a, b) => comparerDates(a.depuisDate!, b.depuisDate!));

  if (!d) {
    if (avecDate.length > 0) return avecDate[avecDate.length - 1].texte;
    return sansDate[0]?.texte ?? "";
  }

  let candidate = sansDate[0]?.texte ?? "";
  for (const r of avecDate) {
    if (comparerDates(r.depuisDate!, d) <= 0) candidate = r.texte;
    else break;
  }
  return candidate;
}
