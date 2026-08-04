import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { Scene, Segment, RolePresence } from "@/types/scenes";
import type { DateJeu } from "@/types/temps";
import { recalculerPointsDeSync } from "@/lib/sync";

export async function creerScene(titreInitial = "Scène sans titre"): Promise<Scene> {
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
