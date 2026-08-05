import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { Entite, TypeEntite, NiveauLieu } from "@/types/entites";
import { champVide } from "@/types/champs";
import { ID_MONDE } from "@/lib/monde";
import { recalculerPointsDeSync } from "@/lib/sync";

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
    // un lieu sans parent explicite se rattache à Eirval : Eirval elle-même (créée hors de cette
    // fonction) est le seul lieu qui reste sans parent.
    parentId: opts.type === "lieu" ? opts.parentId ?? ID_MONDE : opts.parentId,
    niveau: opts.type === "lieu" ? opts.niveau ?? "lieu" : undefined,
    origineId: opts.type !== "lieu" ? opts.origineId : undefined,
    champs: {},
    stats: {},
    tags: [],
    notesEnVrac: "",
    archive: false,
    creeLe: now,
    modifieLe: now,
  };
  await db.entites.add(entite);
  return entite;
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

/** Corrige une révision existante (texte et/ou date) : une faute de frappe ne doit pas rester un
 * artefact permanent et ineffaçable. */
export async function modifierRevision(
  entiteId: string,
  cle: string,
  index: number,
  texte: string,
  depuisDate?: Entite["dateApparition"],
): Promise<void> {
  const entite = await db.entites.get(entiteId);
  const champ = entite?.champs[cle];
  if (!champ || !champ.revisions[index]) return;
  const revisions = [...champ.revisions];
  revisions[index] = { texte, depuisDate };
  await db.entites.update(entiteId, {
    champs: { ...entite.champs, [cle]: { revisions } },
    modifieLe: maintenant(),
  });
}

export async function supprimerRevision(entiteId: string, cle: string, index: number): Promise<void> {
  const entite = await db.entites.get(entiteId);
  const champ = entite?.champs[cle];
  if (!champ || !champ.revisions[index]) return;
  const revisions = champ.revisions.filter((_, i) => i !== index);
  await db.entites.update(entiteId, {
    champs: { ...entite.champs, [cle]: { revisions } },
    modifieLe: maintenant(),
  });
}

export async function archiverEntite(id: string): Promise<void> {
  await db.entites.update(id, { archive: true, modifieLe: maintenant() });
}

export async function restaurerEntite(id: string): Promise<void> {
  await db.entites.update(id, { archive: false, modifieLe: maintenant() });
}

export interface ImpactSuppression {
  relations: number;
  etatAppliques: number;
  segmentsTouches: number;
  scenesDistinctes: number;
  lieuxEnfants: number;
}

/** Calcule ce qui sera affecté par une suppression définitive, pour prévenir avant confirmation
 * (rien ne doit disparaître silencieusement). */
export async function calculerImpactSuppression(id: string): Promise<ImpactSuppression> {
  const [relations, etatAppliques, scenes, lieuxEnfants] = await Promise.all([
    db.relations.filter((r) => r.sourceId === id || r.cibleId === id).count(),
    db.etatAppliques.filter((e) => e.cibleId === id).count(),
    db.scenes.toArray(),
    db.entites.filter((e) => e.type === "lieu" && e.parentId === id).count(),
  ]);

  let segmentsTouches = 0;
  let scenesDistinctes = 0;
  for (const scene of scenes) {
    const touche = scene.segments.some(
      (s) => s.lieuId === id || s.presences.some((p) => p.entiteId === id),
    );
    if (!touche) continue;
    scenesDistinctes++;
    segmentsTouches += scene.segments.filter(
      (s) => s.lieuId === id || s.presences.some((p) => p.entiteId === id),
    ).length;
  }

  return { relations, etatAppliques, segmentsTouches, scenesDistinctes, lieuxEnfants };
}

/** Supprime une entité et nettoie en cascade tout ce qui pointait vers elle, pour qu'aucun
 * enregistrement ne survive en pointant dans le vide. */
export async function supprimerDefinitivement(id: string): Promise<void> {
  const entite = await db.entites.get(id);
  const parentDeRepli = entite?.parentId ?? ID_MONDE;

  await db.transaction(
    "rw",
    [db.entites, db.relations, db.etatAppliques, db.scenes, db.textes, db.calendriers],
    async () => {
      const relationsTouchees = await db.relations
        .filter((r) => r.sourceId === id || r.cibleId === id)
        .toArray();
      await db.relations.bulkDelete(relationsTouchees.map((r) => r.id));

      const etatsTouches = await db.etatAppliques.filter((e) => e.cibleId === id).toArray();
      await db.etatAppliques.bulkDelete(etatsTouches.map((e) => e.id));

      const scenes = await db.scenes.toArray();
      for (const scene of scenes) {
        let modifie = false;
        const segments = scene.segments.map((seg) => {
          let s = seg;
          if (s.presences.some((p) => p.entiteId === id)) {
            s = { ...s, presences: s.presences.filter((p) => p.entiteId !== id) };
            modifie = true;
          }
          if (s.lieuId === id) {
            s = { ...s, lieuId: undefined };
            modifie = true;
          }
          return s;
        });
        if (modifie) {
          await db.scenes.update(scene.id, { segments, modifieLe: maintenant() });
        }
      }

      const textesTouches = await db.textes.filter((t) => t.entiteId === id).toArray();
      for (const t of textesTouches) {
        await db.textes.update(t.id, { entiteId: undefined, modifieLe: maintenant() });
      }

      const enfants = await db.entites.filter((e) => e.type === "lieu" && e.parentId === id).toArray();
      for (const e of enfants) {
        await db.entites.update(e.id, { parentId: parentDeRepli, modifieLe: maintenant() });
      }

      const origines = await db.entites.filter((e) => e.origineId === id).toArray();
      for (const e of origines) {
        await db.entites.update(e.id, { origineId: undefined, modifieLe: maintenant() });
      }

      const calendriersTouches = await db.calendriers.filter((c) => c.planeteId === id).toArray();
      await db.calendriers.bulkDelete(calendriersTouches.map((c) => c.id));

      await db.entites.delete(id);
    },
  );

  await recalculerPointsDeSync();
}

/** Tous les tags déjà utilisés dans la base, triés alphabétiquement — sert l'autocomplétion. */
export async function tagsConnus(): Promise<string[]> {
  const toutes = await db.entites.filter((e) => !e.archive).toArray();
  const set = new Set<string>();
  for (const e of toutes) for (const t of e.tags ?? []) set.add(t);
  return [...set].sort((a, b) => a.localeCompare(b));
}

/** Les tags les plus utilisés, par fréquence décroissante — sert le filtre du Codex. */
export async function tagsPopulaires(limite = 15): Promise<string[]> {
  const toutes = await db.entites.filter((e) => !e.archive).toArray();
  const comptes = new Map<string, number>();
  for (const e of toutes) for (const t of e.tags ?? []) comptes.set(t, (comptes.get(t) ?? 0) + 1);
  return [...comptes.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limite)
    .map(([t]) => t);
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
