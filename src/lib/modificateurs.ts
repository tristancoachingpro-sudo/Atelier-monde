import { db } from "@/db/db";
import type { Entite } from "@/types/entites";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import { estBrouillon } from "@/types/scenes";
import { valeurEffective, milieuPalier, palierPourValeur, type StatDefinition } from "@/types/stats";
import { etatsActifsSurEntite } from "@/lib/etats";
import { referenceMaintenant } from "@/lib/dateRef";

export interface DetailModificateur {
  source: string;
  deltaPaliers: number;
}

export interface StatCalcul {
  base?: number;
  effective?: number;
  details: DetailModificateur[];
}

/** Porteur déduit d'un objet : dernier segment où l'objet et une autre entité sont présents ensemble. */
export async function porteurDeduit(objetId: string): Promise<string | undefined> {
  const objet = await db.entites.get(objetId);
  if (objet?.champs?.__porteurId) {
    // porteur déclaré à la main, stocké hors du modèle de révisions (cf. Fiche Objet)
  }
  const scenes = await db.scenes.filter((s) => !s.archive && !estBrouillon(s)).toArray();
  let meilleure: { date: DateJeu; porteurId: string } | undefined;
  for (const scene of scenes) {
    for (const seg of scene.segments) {
      if (!seg.date) continue;
      const presentObjet = seg.presences.some((p) => p.entiteId === objetId && p.role === "present");
      if (!presentObjet) continue;
      const autre = seg.presences.find((p) => p.entiteId !== objetId && p.role === "present");
      if (!autre) continue;
      if (!meilleure || comparerDates(seg.date, meilleure.date) > 0) {
        meilleure = { date: seg.date, porteurId: autre.entiteId };
      }
    }
  }
  return meilleure?.porteurId;
}

/** Déplace un palier de N crans sur l'échelle de la stat (pour les modificateurs à delta_paliers). */
function deplacerPalier(def: StatDefinition, valeur: number, delta: number): number {
  const tries = [...def.paliers].sort((a, b) => a.ordre - b.ordre);
  const idx = tries.findIndex((p) => valeur >= p.min && valeur <= p.max);
  if (idx === -1) return valeur;
  const nouvelIdx = Math.max(0, Math.min(tries.length - 1, idx + delta));
  return milieuPalier(tries[nouvelIdx]);
}

export async function calculerStat(entite: Entite, def: StatDefinition, dateRef?: DateJeu): Promise<StatCalcul> {
  const sv = entite.stats[def.id];
  const base = valeurEffective(def, sv);
  const details: DetailModificateur[] = [];

  if (base === undefined) return { base: undefined, effective: undefined, details: [] };

  let valeur = base;

  // Modificateurs d'objets portés (§5.7)
  const objets = await db.entites.filter((e) => e.type === "objet" && !e.archive).toArray();
  for (const objet of objets) {
    const mod = objet.modificateurs?.find((m) => m.statId === def.id);
    if (!mod) continue;
    const porteur = objet.champs?.__porteurId ? undefined : await porteurDeduit(objet.id);
    if (porteur === entite.id) {
      valeur = deplacerPalier(def, valeur, mod.deltaPaliers);
      details.push({ source: `Objet : ${objet.nom}`, deltaPaliers: mod.deltaPaliers });
    }
  }

  // Modificateurs des états actifs
  const ref = dateRef ?? (await referenceMaintenant()) ?? { an: 0, jour: 1 };
  const etats = await etatsActifsSurEntite(entite.id, ref);
  for (const e of etats) {
    const mod = e.def.modificateurs.find((m) => m.statId === def.id);
    if (!mod) continue;
    valeur = deplacerPalier(def, valeur, mod.deltaPaliers);
    details.push({ source: `État : ${e.def.nom}`, deltaPaliers: mod.deltaPaliers });
  }

  return { base, effective: valeur, details };
}

export function palierDe(def: StatDefinition, valeur: number | undefined) {
  if (valeur === undefined) return undefined;
  return palierPourValeur(def, valeur);
}

/** Aperçu en clair d'un modificateur : le palier qu'il donnerait en partant du palier médian de
 * l'échelle (un objet n'a pas de valeur propre pour la stat qu'il modifie — c'est toujours celle
 * du porteur qui se déplace). */
export function apercuModificateur(def: StatDefinition, deltaPaliers: number): string | undefined {
  const tries = [...def.paliers].sort((a, b) => a.ordre - b.ordre);
  if (tries.length === 0) return undefined;
  const idxMedian = Math.floor((tries.length - 1) / 2);
  const idxCible = Math.max(0, Math.min(tries.length - 1, idxMedian + deltaPaliers));
  return tries[idxCible]?.nom;
}
