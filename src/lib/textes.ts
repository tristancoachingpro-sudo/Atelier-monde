import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { Texte, Chapitre } from "@/types/textes";

export async function creerTexte(opts: { titre?: string; categorie?: string; entiteId?: string } = {}): Promise<Texte> {
  const now = maintenant();
  const texte: Texte = {
    id: genId(),
    titre: opts.titre?.trim() || "Sans titre",
    categorie: opts.categorie?.trim() || "Histoire",
    chapitres: [{ id: genId(), titre: "", texte: "", ordre: 0 }],
    entiteId: opts.entiteId,
    archive: false,
    creeLe: now,
    modifieLe: now,
  };
  await db.textes.add(texte);
  return texte;
}

export async function sauvegarderTexte(texte: Texte): Promise<void> {
  await db.textes.put({ ...texte, modifieLe: maintenant() });
}

export function nouveauChapitre(ordre: number): Chapitre {
  return { id: genId(), titre: "", texte: "", ordre };
}

export async function archiverTexte(id: string): Promise<void> {
  await db.textes.update(id, { archive: true, modifieLe: maintenant() });
}

export async function restaurerTexte(id: string): Promise<void> {
  await db.textes.update(id, { archive: false, modifieLe: maintenant() });
}

export async function supprimerTexteDefinitivement(id: string): Promise<void> {
  await db.textes.delete(id);
}

/** Catégories déjà utilisées, pour les proposer sans jamais les imposer. */
export async function categoriesConnues(): Promise<string[]> {
  const tous = await db.textes.toArray();
  return [...new Set(tous.map((t) => t.categorie).filter(Boolean))].sort();
}
