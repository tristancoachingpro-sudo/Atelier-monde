import { db } from "@/db/db";
import type { Scene, Segment } from "@/types/scenes";
import { estBrouillon } from "@/types/scenes";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import type { Refus, LienCause } from "@/types/refus";
import type { Avertissement } from "@/types/avertissements";
import { rendImpossibleActif, etatsActifsSurEntite } from "@/lib/etats";
import { timelinePresences } from "@/lib/position";

async function labelScene(sceneId: string): Promise<string> {
  const s = await db.scenes.get(sceneId);
  return s?.titre ?? "Scène";
}

/**
 * Contrôle un segment (présences, date, lieu) et renvoie :
 * - blocages : les 4 impossibilités dures du §6.2 (liste fermée, jamais un 5e cas)
 * - avertissements : tout le reste, doux, ignorables
 */
export async function controlerSegment(
  scene: Scene,
  segment: Segment,
): Promise<{ blocages: Refus[]; avertissements: Avertissement[] }> {
  const blocages: Refus[] = [];
  const avertissements: Avertissement[] = [];

  if (!segment.lieuId || !segment.date) {
    // en brouillon : aucun contrôle (§4.4)
    return { blocages, avertissements };
  }

  const date = segment.date;
  const origine = { sceneId: scene.id, segmentOrdre: segment.ordre };

  for (const presence of segment.presences) {
    const entite = await db.entites.get(presence.entiteId);
    if (!entite) continue;

    if (presence.role === "mentionne") {
      // Mentionné : jamais bloqué, avertissement doux seulement si état impossible actif.
      const impossible = await rendImpossibleActif(entite.id, date, origine);
      if (impossible) {
        avertissements.push({
          cle: `${scene.id}:${segment.ordre}:mention_impossible:${entite.id}`,
          type: "mention_impossible",
          message: `${entite.nom} est mentionné·e alors que l'état "${impossible.def.nom}" est actif depuis ${dateTxt(impossible.applique.dateDebut)}.`,
          lienSceneId: impossible.applique.sceneId,
          lienSegmentOrdre: impossible.applique.segmentOrdre,
        });
      }
      continue;
    }

    // Présent : soumis aux blocages durs.

    // Blocage 1 : état rend_impossible actif à cette date.
    const impossible = await rendImpossibleActif(entite.id, date, origine);
    if (impossible) {
      const lienCause: LienCause = {
        sceneId: impossible.applique.sceneId,
        segmentOrdre: impossible.applique.segmentOrdre,
        label: `${impossible.def.nom} appliqué à ${entite.nom}`,
      };
      blocages.push({
        cause: "etat_impossible",
        message: `${entite.nom} porte l'état "${impossible.def.nom}" (actif depuis ${dateTxt(impossible.applique.dateDebut)}). Cette scène se déroule le ${dateTxt(date)}.`,
        liens: [lienCause],
        champFautif: "presence",
      });
    }

    // Blocage 2 : présent avant sa date_apparition.
    if (entite.dateApparition && comparerDates(date, entite.dateApparition) < 0) {
      blocages.push({
        cause: "avant_apparition",
        message: `${entite.nom} n'existe pas encore le ${dateTxt(date)} (apparition le ${dateTxt(entite.dateApparition)}).`,
        liens: [],
        champFautif: "date",
      });
    }

    // Blocage 3 : double présence (même entité, même instant, lieux différents).
    const timeline = await timelinePresences();
    const collisions = timeline.filter(
      (e) =>
        e.entiteId === entite.id &&
        comparerDates(e.date, date) === 0 &&
        e.lieuId !== segment.lieuId &&
        !(e.sceneId === scene.id && e.segmentOrdre === segment.ordre),
    );
    for (const c of collisions) {
      blocages.push({
        cause: "double_presence",
        message: `${entite.nom} est déjà présent·e ailleurs au ${dateTxt(date)}.`,
        liens: [{ sceneId: c.sceneId, segmentOrdre: c.segmentOrdre, label: await labelScene(c.sceneId) }],
        champFautif: "presence",
      });
    }
  }

  return { blocages, avertissements };
}

/**
 * Blocage 4 : application rétroactive d'un état rend_impossible qui rendrait
 * impossibles des scènes déjà écrites. Renvoie la liste complète des scènes qui coincent.
 */
export async function controlerApplicationRetroactive(
  cibleId: string,
  dateDebut: DateJeu,
  rendImpossible: boolean,
  origine?: { sceneId: string; segmentOrdre: number },
): Promise<Refus | null> {
  if (!rendImpossible) return null;

  const scenes = await db.scenes.filter((s) => !s.archive && !estBrouillon(s)).toArray();
  const concernees: LienCause[] = [];

  for (const scene of scenes) {
    for (const seg of scene.segments) {
      if (!seg.date || comparerDates(seg.date, dateDebut) < 0) continue;
      if (origine && scene.id === origine.sceneId && seg.ordre === origine.segmentOrdre) continue;
      const presentIci = seg.presences.some((p) => p.entiteId === cibleId && p.role === "present");
      if (presentIci) {
        concernees.push({ sceneId: scene.id, segmentOrdre: seg.ordre, label: scene.titre });
        continue;
      }
      // cible peut être un lieu : toute scène qui s'y déroule après la date devient impossible
      if (seg.lieuId === cibleId) {
        concernees.push({ sceneId: scene.id, segmentOrdre: seg.ordre, label: scene.titre });
      }
    }
  }

  if (concernees.length === 0) return null;

  return {
    cause: "retroactif_impossible",
    message: `Cette application rétroactive rendrait ${concernees.length} scène(s) existante(s) impossible(s).`,
    liens: [concernees[0]],
    champFautif: "date",
    scenesConcernees: concernees,
  };
}

function dateTxt(d: DateJeu): string {
  return `An ${d.an}, jour ${d.jour}${d.heure !== undefined ? `, ${d.heure}h` : ""}`;
}

export async function etatsActifsPourAffichage(entiteId: string, date: DateJeu) {
  return etatsActifsSurEntite(entiteId, date);
}
