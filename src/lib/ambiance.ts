import { db } from "@/db/db";
import type { Ambiance } from "@/types/ambiances";
import { AMBIANCE_DEFAUT } from "@/types/ambiances";
import type { Entite } from "@/types/entites";

/** Ambiance héritée depuis le nœud jusqu'à la racine, ou l'ambiance par défaut de l'univers (§10.6). */
export async function ambianceEffective(entite: Entite): Promise<Ambiance> {
  let lieuDepart: Entite | undefined = entite.type === "lieu" ? entite : undefined;
  if (!lieuDepart && entite.origineId) lieuDepart = await db.entites.get(entite.origineId);

  let courant = lieuDepart;
  const vus = new Set<string>();
  while (courant) {
    if (courant.ambianceId) {
      const a = await db.ambiances.get(courant.ambianceId);
      if (a) return a;
    }
    if (!courant.parentId || vus.has(courant.parentId)) break;
    vus.add(courant.parentId);
    courant = await db.entites.get(courant.parentId);
  }

  const univers = await db.univers.get("univers");
  if (univers?.ambianceDefautId) {
    const a = await db.ambiances.get(univers.ambianceDefautId);
    if (a) return a;
  }

  return { id: "defaut", creeLe: "", ...AMBIANCE_DEFAUT };
}
