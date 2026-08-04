import { db } from "@/db/db";
import type { Calendrier } from "@/types/calendrier";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import type { Entite } from "@/types/entites";

/** Calendrier effectif pour ancrer une scène sur une "planète" : celui déclaré,
 * ou le calendrier de la dernière horloge utilisée si la planète est une esquisse (§7.3). */
export async function calendrierEffectifPourPlanete(planeteId: string): Promise<Calendrier | undefined> {
  const cal = await db.calendriers.where("planeteId").equals(planeteId).first();
  if (cal) return cal;
  return undefined;
}

export async function calendrierDeLieu(lieuId: string): Promise<Calendrier | undefined> {
  const planeteId = await remonterJusquaPlanete(lieuId);
  if (!planeteId) return undefined;
  return calendrierEffectifPourPlanete(planeteId);
}

/** Remonte l'arbre spatial depuis un lieu jusqu'à trouver le nœud de niveau "planete". */
export async function remonterJusquaPlanete(lieuId: string): Promise<string | undefined> {
  let courant: Entite | undefined = await db.entites.get(lieuId);
  const vus = new Set<string>();
  while (courant) {
    if (vus.has(courant.id)) return undefined; // boucle défensive
    vus.add(courant.id);
    if (courant.niveau === "planete") return courant.id;
    if (!courant.parentId) return undefined;
    courant = await db.entites.get(courant.parentId);
  }
  return undefined;
}

/** Le Maintenant d'une horloge = date la plus avancée jamais écrite sur cette planète (brouillons exclus). */
export async function maintenantHorloge(planeteId: string): Promise<DateJeu | undefined> {
  const scenes = await db.scenes.filter((s) => !s.archive).toArray();
  let max: DateJeu | undefined;
  for (const scene of scenes) {
    for (const seg of scene.segments) {
      if (!seg.lieuId || !seg.date) continue;
      const segPlanete = await remonterJusquaPlanete(seg.lieuId);
      if (segPlanete !== planeteId) continue;
      if (!max || comparerDates(seg.date, max) > 0) max = seg.date;
    }
  }
  return max;
}

/** Formate une date selon le calendrier : jour solaire n°X, ou via mois/noms si définis. */
export function formaterDate(cal: Calendrier | undefined, d: DateJeu): string {
  const ere = cal?.nomEre ?? "An";
  const heureTxt = d.heure !== undefined ? `, ${d.heure}h` : "";

  if (!cal || !cal.mois || cal.mois.length === 0) {
    return `${ere} ${d.an}, jour solaire n° ${d.jour}${heureTxt}`;
  }

  let reste = d.jour;
  for (const m of cal.mois) {
    if (reste <= m.longueur) {
      return `${m.nom} ${reste}, ${ere} ${d.an}${heureTxt}`;
    }
    reste -= m.longueur;
  }
  return `${ere} ${d.an}, jour solaire n° ${d.jour}${heureTxt}`;
}

export function dateValide(cal: Calendrier | undefined, d: DateJeu): boolean {
  if (d.jour < 1) return false;
  if (cal && d.jour > cal.joursParAn) return false;
  if (d.heure !== undefined) {
    const maxH = cal?.heuresParJour ?? 24;
    if (d.heure < 0 || d.heure >= maxH) return false;
  }
  return true;
}
