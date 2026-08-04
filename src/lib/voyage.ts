import { db } from "@/db/db";
import type { Avertissement } from "@/types/avertissements";
import { valeurEffective } from "@/types/stats";
import { remonterJusquaPlanete } from "@/lib/calendrier";
import { comparerDates } from "@/types/temps";
import type { DateJeu } from "@/types/temps";

const SECONDES_PAR_AN = 480 * 24 * 3600; // approximation neutre pour convertir jours de jeu -> secondes (jours*heures fixes)
const KM_PAR_ANNEE_LUMIERE = 9.4607e12;

/** Avertissement doux (§7.6) : compare durée de voyage théorique (distance / vitesse) à l'écart réel. */
export async function avertissementVoyage(
  entiteId: string,
  lieuDepartId: string,
  dateDepart: DateJeu,
  lieuArriveeId: string,
  dateArrivee: DateJeu,
): Promise<Avertissement | null> {
  const planeteDepart = await remonterJusquaPlanete(lieuDepartId);
  const planeteArrivee = await remonterJusquaPlanete(lieuArriveeId);
  if (!planeteDepart || !planeteArrivee || planeteDepart === planeteArrivee) return null;

  const depart = await db.entites.get(planeteDepart);
  const distance = depart?.distances?.find((d) => d.versId === planeteArrivee)?.anneesLumiere;
  if (!distance) return null;

  const statsVitesse = await db.statDefinitions
    .filter((s) => !s.archive && s.quantifiee && s.nom.toLowerCase().includes("vitesse"))
    .toArray();
  if (statsVitesse.length === 0) return null;

  const entite = await db.entites.get(entiteId);
  if (!entite) return null;

  for (const statDef of statsVitesse) {
    const sv = entite.stats[statDef.id];
    const vitesseKmS = valeurEffective(statDef, sv);
    if (vitesseKmS === undefined || vitesseKmS <= 0) continue;

    const distanceKm = distance * KM_PAR_ANNEE_LUMIERE;
    const dureeSecondes = distanceKm / vitesseKmS;
    const dureeJours = dureeSecondes / (SECONDES_PAR_AN / 480);

    const ecartJours = ecartEnJours(dateDepart, dateArrivee);
    if (ecartJours < dureeJours) {
      return {
        cle: `voyage:${entiteId}:${planeteDepart}:${planeteArrivee}:${dateArrivee.an}-${dateArrivee.jour}`,
        type: "duree_voyage",
        message: `À ${vitesseKmS} km/s, ${entite.nom} mettrait environ ${Math.ceil(dureeJours)} jour(s) pour parcourir ${distance} années-lumière. L'écart écrit n'est que de ${Math.ceil(ecartJours)} jour(s).`,
      };
    }
  }
  return null;
}

function ecartEnJours(a: DateJeu, b: DateJeu): number {
  if (comparerDates(a, b) > 0) [a, b] = [b, a];
  const joursA = a.an * 480 + a.jour + (a.heure ?? 0) / 24;
  const joursB = b.an * 480 + b.jour + (b.heure ?? 0) / 24;
  return joursB - joursA;
}
