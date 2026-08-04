import { db } from "@/db/db";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import { estBrouillon } from "@/types/scenes";

export interface PresenceEvenement {
  entiteId: string;
  lieuId: string;
  date: DateJeu;
  sceneId: string;
  segmentOrdre: number;
}

/** Construit la timeline de présence "present" (pas "mentionne") de toutes les entités,
 * scènes archivées et brouillons exclus. Triée par date croissante. */
export async function timelinePresences(): Promise<PresenceEvenement[]> {
  const scenes = await db.scenes.filter((s) => !s.archive && !estBrouillon(s)).toArray();
  const evts: PresenceEvenement[] = [];
  for (const scene of scenes) {
    for (const seg of scene.segments) {
      if (!seg.lieuId || !seg.date) continue;
      for (const p of seg.presences) {
        if (p.role !== "present") continue;
        evts.push({
          entiteId: p.entiteId,
          lieuId: seg.lieuId,
          date: seg.date,
          sceneId: scene.id,
          segmentOrdre: seg.ordre,
        });
      }
    }
  }
  evts.sort((a, b) => comparerDates(a.date, b.date));
  return evts;
}

export interface PositionActuelle {
  lieuId: string;
  sceneId: string;
  segmentOrdre: number;
  date: DateJeu;
}

/** Position déduite d'une entité : lieu du segment "present" le plus récent (§4.5). */
export async function positionActuelle(entiteId: string): Promise<PositionActuelle | undefined> {
  const timeline = await timelinePresences();
  const mine = timeline.filter((e) => e.entiteId === entiteId);
  if (mine.length === 0) return undefined;
  const dernier = mine[mine.length - 1];
  return {
    lieuId: dernier.lieuId,
    sceneId: dernier.sceneId,
    segmentOrdre: dernier.segmentOrdre,
    date: dernier.date,
  };
}

/** Entités dont la position actuelle est exactement ce lieu. */
export async function habitantsActuels(lieuId: string): Promise<string[]> {
  const timeline = await timelinePresences();
  const parEntite = new Map<string, PresenceEvenement>();
  for (const e of timeline) {
    parEntite.set(e.entiteId, e); // le dernier écrase les précédents (déjà trié croissant)
  }
  const habitants: string[] = [];
  for (const [entiteId, evt] of parEntite) {
    if (evt.lieuId === lieuId) habitants.push(entiteId);
  }
  return habitants;
}
