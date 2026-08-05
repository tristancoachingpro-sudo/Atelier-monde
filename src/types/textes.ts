/**
 * Un Texte est un écrit long, libre de toute contrainte : ni lieu, ni date, ni contrôle de
 * cohérence. C'est ce qui manque aux scènes pour raconter une histoire suivie.
 *
 * Rattaché à une entité (`entiteId`), il devient le contenu de cette entité : le livre qu'un
 * personnage trouve dans une scène s'écrit ainsi de l'intérieur.
 */
export interface Chapitre {
  id: string;
  titre: string;
  texte: string;
  ordre: number;
  /** si présent, ce chapitre n'est pas du texte libre : il reprend une scène existante.
   * L'histoire peut ainsi enchaîner des passages écrits et des scènes déjà jouées. */
  sceneId?: string;
}

export interface Texte {
  id: string;
  titre: string;
  /** libre et mémorisée au fil de l'eau : Histoire, Livre, Légende, Journal, Traité, Poème… */
  categorie: string;
  chapitres: Chapitre[];
  /** entité dont ce texte est le contenu (un livre, une stèle, un grimoire…) */
  entiteId?: string;
  arcId?: string;
  archive: boolean;
  creeLe: string;
  modifieLe: string;
}

export const CATEGORIES_SUGGEREES = [
  "Histoire",
  "Livre",
  "Légende",
  "Journal",
  "Traité",
  "Poème",
  "Chronique",
  "Lettre",
  "Prophétie",
];

export function motsDuTexte(t: Texte): number {
  return t.chapitres.reduce((acc, c) => acc + (c.texte.trim() ? c.texte.trim().split(/\s+/).length : 0), 0);
}

export function estChapitreScene(c: Chapitre): boolean {
  return !!c.sceneId;
}
