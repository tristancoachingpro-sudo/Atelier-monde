import { db } from "@/db/db";
import { genId } from "@/lib/id";
import type { PartRoue } from "@/types/roue";
import { pourcentVersMicro, ECHELLE_MICRO } from "@/types/roue";
import { calculerStat } from "@/lib/modificateurs";

/** Poids strictement proportionnels aux valeurs effectives (§8.4). Aucun plancher, aucune compression. */
export async function calculerPoidsComparaison(entiteIds: string[], statId: string): Promise<PartRoue[]> {
  const def = await db.statDefinitions.get(statId);
  if (!def) return [];

  const valeurs: { entiteId: string; nom: string; valeur: number | undefined }[] = [];
  for (const id of entiteIds) {
    const e = await db.entites.get(id);
    if (!e) continue;
    const calcul = await calculerStat(e, def);
    valeurs.push({ entiteId: id, nom: e.nom, valeur: calcul.effective });
  }

  const toutesManquantes = valeurs.every((v) => v.valeur === undefined);
  if (toutesManquantes) {
    const pct = 100 / valeurs.length;
    return valeurs.map((v) => ({ id: genId(), libelle: v.nom, entiteId: v.entiteId, poidsMicro: pourcentVersMicro(pct) }));
  }

  const somme = valeurs.reduce((acc, v) => acc + (v.valeur ?? 0), 0);
  if (somme <= 0) {
    const pct = 100 / valeurs.length;
    return valeurs.map((v) => ({ id: genId(), libelle: v.nom, entiteId: v.entiteId, poidsMicro: pourcentVersMicro(pct) }));
  }

  const parts = valeurs.map((v) => {
    const pct = ((v.valeur ?? 0) / somme) * 100;
    return { id: genId(), libelle: v.nom, entiteId: v.entiteId, poidsMicro: pourcentVersMicro(pct) };
  });

  // ajustement d'arrondi sur la dernière part pour retomber exactement à 100
  const sommeMicroCalc = parts.reduce((acc, p) => acc + p.poidsMicro, 0n);
  const ecart = ECHELLE_MICRO - sommeMicroCalc;
  if (parts.length > 0) parts[parts.length - 1].poidsMicro += ecart;

  return parts;
}
