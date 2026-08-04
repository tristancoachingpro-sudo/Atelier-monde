import { db } from "@/db/db";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import { estBrouillon } from "@/types/scenes";

/**
 * Référence "maintenant" transversale (toutes horloges confondues), utilisée pour l'affichage
 * par défaut des fiches (états actifs, stats effectives) : la date la plus tardive connue,
 * tous horizons confondus. Les frises par horloge (§7.4) utilisent leur propre Maintenant local.
 */
export async function referenceMaintenant(): Promise<DateJeu | undefined> {
  let max: DateJeu | undefined;
  const scenes = await db.scenes.filter((s) => !s.archive && !estBrouillon(s)).toArray();
  for (const s of scenes) {
    for (const seg of s.segments) {
      if (!seg.date) continue;
      if (!max || comparerDates(seg.date, max) > 0) max = seg.date;
    }
  }
  const etats = await db.etatAppliques.toArray();
  for (const e of etats) {
    if (!max || comparerDates(e.dateDebut, max) > 0) max = e.dateDebut;
  }
  return max;
}
