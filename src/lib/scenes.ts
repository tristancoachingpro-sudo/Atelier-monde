import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { Scene, Segment, RolePresence } from "@/types/scenes";
import type { DateJeu } from "@/types/temps";
import { recalculerPointsDeSync } from "@/lib/sync";

export const TITRE_SCENE_PAR_DEFAUT = "Scène sans titre";

export async function creerScene(titreInitial = TITRE_SCENE_PAR_DEFAUT): Promise<Scene> {
  const now = maintenant();
  const scene: Scene = {
    id: genId(),
    titre: titreInitial,
    segments: [
      { ordre: 0, texte: "", presences: [] },
    ],
    archive: false,
    creeLe: now,
    modifieLe: now,
  };
  await db.scenes.add(scene);
  return scene;
}

/** Une scène « vierge » : ouverte par le raccourci Écrire, jamais touchée. Rien n'a été perdu
 * si elle disparaît — elle n'a jamais existé pour l'utilisateur. */
export function estSceneVierge(scene: Scene): boolean {
  if (scene.titre !== TITRE_SCENE_PAR_DEFAUT) return false;
  if (scene.arcId) return false;
  if (scene.segments.length !== 1) return false;
  const seg = scene.segments[0];
  return !seg.lieuId && !seg.date && seg.texte.trim() === "" && seg.presences.length === 0;
}

/** Supprime en une fois toutes les scènes vierges déjà accumulées (ex : taps répétés sur
 * l'onglet Écrire avant que le nettoyage à l'abandon n'existe). Renvoie le nombre supprimé. */
export async function nettoyerBrouillonsVides(): Promise<number> {
  const toutes = await db.scenes.filter((s) => !s.archive).toArray();
  const vierges = toutes.filter(estSceneVierge);
  if (vierges.length === 0) return 0;
  await db.scenes.bulkDelete(vierges.map((s) => s.id));
  await recalculerPointsDeSync();
  return vierges.length;
}

export async function sauvegarderScene(scene: Scene): Promise<void> {
  await db.scenes.put({ ...scene, modifieLe: maintenant() });
  await recalculerPointsDeSync();
}

export function nouveauSegment(ordre: number, lieuId?: string, date?: DateJeu): Segment {
  return { ordre, lieuId, date, texte: "", presences: [] };
}

export function definirPresence(segment: Segment, entiteId: string, role: RolePresence): Segment {
  const existe = segment.presences.find((p) => p.entiteId === entiteId);
  if (existe) {
    existe.role = role;
    return segment;
  }
  segment.presences = [...segment.presences, { entiteId, role }];
  return segment;
}

export function retirerPresence(segment: Segment, entiteId: string): Segment {
  segment.presences = segment.presences.filter((p) => p.entiteId !== entiteId);
  return segment;
}

export async function archiverScene(id: string): Promise<void> {
  await db.scenes.update(id, { archive: true, modifieLe: maintenant() });
  await recalculerPointsDeSync();
}

export async function restaurerScene(id: string): Promise<void> {
  await db.scenes.update(id, { archive: false, modifieLe: maintenant() });
  await recalculerPointsDeSync();
}

export async function supprimerSceneDefinitivement(id: string): Promise<void> {
  await db.scenes.delete(id);
  await recalculerPointsDeSync();
}

export interface Backlink {
  sceneId: string;
  sceneTitre: string;
  segmentOrdre: number;
  role: RolePresence;
}

/** Backlinks "apparaît dans...", séparés présent/mentionné (§9). */
export async function backlinksPour(entiteId: string): Promise<Backlink[]> {
  const scenes = await db.scenes.filter((s) => !s.archive).toArray();
  const resultat: Backlink[] = [];
  for (const scene of scenes) {
    for (const seg of scene.segments) {
      const presence = seg.presences.find((p) => p.entiteId === entiteId);
      if (presence) {
        resultat.push({
          sceneId: scene.id,
          sceneTitre: scene.titre,
          segmentOrdre: seg.ordre,
          role: presence.role,
        });
      }
    }
  }
  return resultat;
}
