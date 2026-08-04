import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import { remonterJusquaPlanete } from "@/lib/calendrier";
import { timelinePresences } from "@/lib/position";
import type { PointDeSync } from "@/types/sync";

/** Recalcule tous les points de synchronisation entre horloges à partir des scènes (§7.5).
 * Émerge des scènes, jamais d'une saisie : on reconstruit systématiquement depuis zéro. */
export async function recalculerPointsDeSync(): Promise<void> {
  const timeline = await timelinePresences();
  const parEntite = new Map<string, typeof timeline>();
  for (const e of timeline) {
    const liste = parEntite.get(e.entiteId) ?? [];
    liste.push(e);
    parEntite.set(e.entiteId, liste);
  }

  const nouveaux: PointDeSync[] = [];
  for (const [entiteId, evts] of parEntite) {
    for (let i = 0; i < evts.length - 1; i++) {
      const a = evts[i];
      const b = evts[i + 1];
      const planeteA = await remonterJusquaPlanete(a.lieuId);
      const planeteB = await remonterJusquaPlanete(b.lieuId);
      if (!planeteA || !planeteB || planeteA === planeteB) continue;
      nouveaux.push({
        id: genId(),
        horlogeA: planeteA,
        dateA: a.date,
        horlogeB: planeteB,
        dateB: b.date,
        sceneId: b.sceneId,
        entiteId,
        creeLe: maintenant(),
      });
    }
  }

  await db.transaction("rw", db.pointsDeSync, async () => {
    await db.pointsDeSync.clear();
    if (nouveaux.length > 0) await db.pointsDeSync.bulkAdd(nouveaux);
  });
}
