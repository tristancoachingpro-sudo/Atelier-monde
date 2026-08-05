import { db } from "@/db/db";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import type { EtatApplique, EtatDefinition } from "@/types/etats";
import type { Entite } from "@/types/entites";
import { timelinePresences } from "@/lib/position";

export interface EtatActif {
  applique: EtatApplique;
  def: EtatDefinition;
}

export interface OrigineSegment {
  sceneId: string;
  segmentOrdre: number;
}

export function ajouterJours(cal: { joursParAn?: number } | undefined, d: DateJeu, jours: number): DateJeu {
  // approximation simple : on ajoute directement au champ "jour", en laissant l'an tel quel
  // suffisant pour comparer une expiration relative sans modéliser un calendrier complet ici.
  return { an: d.an, jour: d.jour + jours, heure: d.heure };
}

/** États appliqués directement à une cible (sans propagation), actifs à la date donnée.
 * `exclureOrigine` ignore un état s'il a été déclaré dans le segment même que l'on est en train
 * de contrôler : la scène où un personnage meurt n'est pas rendue impossible par sa propre mort. */
export async function etatsDirectsActifs(
  cibleId: string,
  date: DateJeu,
  exclureOrigine?: OrigineSegment,
): Promise<EtatActif[]> {
  const appliques = await db.etatAppliques.where("cibleId").equals(cibleId).toArray();
  const defs = await db.etatDefinitions.toArray();
  const defsById = new Map(defs.map((d) => [d.id, d]));

  const parDef = new Map<string, EtatApplique[]>();
  for (const a of appliques) {
    const liste = parDef.get(a.etatDefId) ?? [];
    liste.push(a);
    parDef.set(a.etatDefId, liste);
  }

  const resultat: EtatActif[] = [];
  for (const [defId, applications] of parDef) {
    const def = defsById.get(defId);
    if (!def) continue;
    applications.sort((a, b) => comparerDates(a.dateDebut, b.dateDebut));

    // dates d'annulation : applications d'états listés dans def.annulePar, sur la même cible
    const annulateurs: DateJeu[] = [];
    if (!def.definitif && def.annulePar.length > 0) {
      for (const autreDefId of def.annulePar) {
        const autres = await db.etatAppliques
          .where("cibleId")
          .equals(cibleId)
          .and((a) => a.etatDefId === autreDefId)
          .toArray();
        for (const a of autres) annulateurs.push(a.dateDebut);
      }
    }

    for (const a of applications) {
      if (exclureOrigine && a.sceneId === exclureOrigine.sceneId && a.segmentOrdre === exclureOrigine.segmentOrdre) continue;
      if (comparerDates(a.dateDebut, date) > 0) continue; // pas encore commencé
      let fin = a.dateFin;
      if (!fin && def.dureeParDefaut) fin = ajouterJours(undefined, a.dateDebut, def.dureeParDefaut);
      if (fin && comparerDates(fin, date) <= 0) continue; // expiré

      const annuleAvant = annulateurs.some(
        (ad) => comparerDates(ad, a.dateDebut) > 0 && comparerDates(ad, date) <= 0,
      );
      if (annuleAvant) continue;

      resultat.push({ applique: a, def });
    }
  }
  return resultat;
}

/** Lieu occupé par une entité à une date donnée (position déduite historique). */
export async function lieuDeEntiteADate(entiteId: string, date: DateJeu): Promise<string | undefined> {
  const timeline = await timelinePresences();
  const mine = timeline.filter((e) => e.entiteId === entiteId && comparerDates(e.date, date) <= 0);
  if (mine.length === 0) return undefined;
  return mine[mine.length - 1].lieuId;
}

/** États actifs sur un lieu, y compris hérités des ancêtres via propagationEnfants. */
export async function etatsActifsSurLieu(
  lieuId: string,
  date: DateJeu,
  exclureOrigine?: OrigineSegment,
): Promise<EtatActif[]> {
  const resultat: EtatActif[] = [...(await etatsDirectsActifs(lieuId, date, exclureOrigine))];
  let courant: Entite | undefined = await db.entites.get(lieuId);
  const vus = new Set<string>([lieuId]);
  while (courant?.parentId && !vus.has(courant.parentId)) {
    vus.add(courant.parentId);
    const parent = await db.entites.get(courant.parentId);
    if (!parent) break;
    const etatsParent = await etatsDirectsActifs(parent.id, date, exclureOrigine);
    for (const e of etatsParent) if (e.def.propagationEnfants) resultat.push(e);
    courant = parent;
  }
  return resultat;
}

/** États actifs sur une entité, propagation habitants comprise (§6.1). */
export async function etatsActifsSurEntite(
  entiteId: string,
  date: DateJeu,
  exclureOrigine?: OrigineSegment,
): Promise<EtatActif[]> {
  const entite = await db.entites.get(entiteId);
  if (!entite) return [];
  if (entite.type === "lieu") return etatsActifsSurLieu(entiteId, date, exclureOrigine);

  const directs = await etatsDirectsActifs(entiteId, date, exclureOrigine);
  const lieuId = await lieuDeEntiteADate(entiteId, date);
  if (!lieuId) return directs;
  const etatsLieu = await etatsActifsSurLieu(lieuId, date, exclureOrigine);
  const herites = etatsLieu.filter((e) => e.def.propagationHabitants);
  return [...directs, ...herites];
}

export async function rendImpossibleActif(
  entiteId: string,
  date: DateJeu,
  exclureOrigine?: OrigineSegment,
): Promise<EtatActif | undefined> {
  const etats = await etatsActifsSurEntite(entiteId, date, exclureOrigine);
  return etats.find((e) => e.def.rendImpossible);
}
