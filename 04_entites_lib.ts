import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { Entite, TypeEntite, NiveauLieu } from "@/types/entites";
import { champVide } from "@/types/champs";

export interface CreationEntite {
  type: TypeEntite;
  nom: string;
  parentId?: string;
  niveau?: NiveauLieu;
  origineId?: string;
}

/** Création en 15 secondes (§2.4) : nom + type suffisent, tout le reste est optionnel. */
export async function creerEntite(opts: CreationEntite): Promise<Entite> {
  const now = maintenant();
  const entite: Entite = {
    id: genId(),
    type: opts.type,
    nom: opts.nom.trim(),
    alias: [],
    parentId: opts.parentId,
    niveau: opts.type === "lieu" ? opts.niveau ?? "lieu" : undefined,
    origineId: opts.type !== "lieu" ? opts.origineId : undefined,
    champs: {},
    stats: {},
    notesEnVrac: "",
    favori: false,
    archive: false,
    creeLe: now,
    modifieLe: now,
  };
  await db.entites.add(entite);
  return entite;
}

export async function basculerFavori(id: string): Promise<void> {
  const entite = await db.entites.get(id);
  if (!entite) return;
  await db.entites.update(id, { favori: !entite.favori, modifieLe: maintenant() });
}

/** Une entité "fantôme" n'est encore qu'un nom : rien n'a été renseigné dessus.
 * Sert à repérer, sans jamais les forcer, les entités qui pourraient être étoffées. */
export function estFantome(e: Entite): boolean {
  const champsRemplis = Object.values(e.champs).some((c) => c.revisions.length > 0);
  const statsRemplies = Object.keys(e.stats).length > 0;
  return !champsRemplis && !statsRemplies && !e.notesEnVrac.trim() && e.alias.length === 0;
}

export async function mettreAJourEntite(id: string, patch: Partial<Entite>): Promise<void> {
  await db.entites.update(id, { ...patch, modifieLe: maintenant() });
}

export async function ajouterRevisionChamp(
  entiteId: string,
  cle: string,
  texte: string,
  depuisDate?: Entite["dateApparition"],
): Promise<void> {
  const entite = await db.entites.get(entiteId);
  if (!entite) return;
  const champ = entite.champs[cle] ?? champVide();
  champ.revisions.push({ texte, depuisDate });
  await db.entites.update(entiteId, {
    champs: { ...entite.champs, [cle]: champ },
    modifieLe: maintenant(),
  });
}

export async function archiverEntite(id: string): Promise<void> {
  await db.entites.update(id, { archive: true, modifieLe: maintenant() });
}

export async function restaurerEntite(id: string): Promise<void> {
  await db.entites.update(id, { archive: false, modifieLe: maintenant() });
}

export async function supprimerDefinitivement(id: string): Promise<void> {
  await db.entites.delete(id);
}

export async function enfantsDirects(parentId: string | undefined): Promise<Entite[]> {
  return db.entites
    .filter((e) => e.type === "lieu" && !e.archive && e.parentId === parentId)
    .toArray();
}

export async function ancetres(lieuId: string): Promise<Entite[]> {
  const chaine: Entite[] = [];
  let courant = await db.entites.get(lieuId);
  const vus = new Set<string>();
  while (courant?.parentId && !vus.has(courant.parentId)) {
    vus.add(courant.parentId);
    const parent = await db.entites.get(courant.parentId);
    if (!parent) break;
    chaine.unshift(parent);
    courant = parent;
  }
  return chaine;
}

export async function sousArbre(lieuId: string): Promise<Entite[]> {
  const resultat: Entite[] = [];
  const file = [lieuId];
  while (file.length > 0) {
    const id = file.shift()!;
    const enfants = await enfantsDirects(id);
    for (const e of enfants) {
      resultat.push(e);
      file.push(e.id);
    }
  }
  return resultat;
}
