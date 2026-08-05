import { db } from "@/db/db";
import type { Calendrier } from "@/types/calendrier";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import type { Entite } from "@/types/entites";

/** Calendrier effectif pour ancrer une scène sur son lieu racine : celui déclaré,
 * ou aucun si ce lieu racine n'a pas encore de calendrier. */
export async function calendrierEffectifPourRacine(racineId: string): Promise<Calendrier | undefined> {
  const cal = await db.calendriers.where("planeteId").equals(racineId).first();
  if (cal) return cal;
  return undefined;
}

export async function calendrierDeLieu(lieuId: string): Promise<Calendrier | undefined> {
  const racineId = await remonterJusquaRacine(lieuId);
  if (!racineId) return undefined;
  return calendrierEffectifPourRacine(racineId);
}

/** Remonte l'arbre spatial depuis un lieu jusqu'à sa racine (le lieu sans parent qui le contient
 * en dernier ressort). Eirval étant un monde unique, tous les lieux partagent la même racine en
 * pratique — mais rien n'empêche d'organiser plusieurs arbres spatiaux séparés si besoin. */
export async function remonterJusquaRacine(lieuId: string): Promise<string | undefined> {
  let courant: Entite | undefined = await db.entites.get(lieuId);
  if (!courant) return undefined;
  const vus = new Set<string>();
  while (courant.parentId && !vus.has(courant.id)) {
    vus.add(courant.id);
    const parent: Entite | undefined = await db.entites.get(courant.parentId);
    if (!parent) break;
    courant = parent;
  }
  return courant.id;
}

/** Le Maintenant d'une horloge = date la plus avancée jamais écrite sous ce lieu racine (brouillons exclus). */
export async function maintenantHorloge(racineId: string): Promise<DateJeu | undefined> {
  const scenes = await db.scenes.filter((s) => !s.archive).toArray();
  let max: DateJeu | undefined;
  for (const scene of scenes) {
    for (const seg of scene.segments) {
      if (!seg.lieuId || !seg.date) continue;
      const segRacine = await remonterJusquaRacine(seg.lieuId);
      if (segRacine !== racineId) continue;
      if (!max || comparerDates(seg.date, max) > 0) max = seg.date;
    }
  }
  return max;
}

/** Nom de la saison en cours à ce jour de l'année, si des saisons sont définies. */
function nomSaison(cal: Calendrier | undefined, jour: number): string | undefined {
  if (!cal?.saisons || cal.saisons.length === 0) return undefined;
  let reste = jour;
  for (const s of cal.saisons) {
    if (reste <= s.longueur) return s.nom;
    reste -= s.longueur;
  }
  return cal.saisons[cal.saisons.length - 1]?.nom;
}

/** Nom du jour de la semaine, si un cycle de jours est défini. Le cycle se poursuit sans se
 * réinitialiser d'une année sur l'autre. */
function nomJourSemaine(cal: Calendrier | undefined, an: number, jour: number): string | undefined {
  if (!cal?.nomsJours || cal.nomsJours.length === 0) return undefined;
  const joursParAn = cal.joursParAn || 1;
  const absolu = an * joursParAn + (jour - 1);
  const idx = ((absolu % cal.nomsJours.length) + cal.nomsJours.length) % cal.nomsJours.length;
  return cal.nomsJours[idx];
}

/** Formate une date selon le calendrier : jour solaire n°X, ou via mois/saisons/jours si définis. */
export function formaterDate(cal: Calendrier | undefined, d: DateJeu): string {
  const ere = cal?.nomEre ?? "An";
  const heureTxt = d.heure !== undefined ? `, ${d.heure}h` : "";
  const jourSemaine = nomJourSemaine(cal, d.an, d.jour);
  const prefixeJour = jourSemaine ? `${jourSemaine} ` : "";
  const saison = nomSaison(cal, d.jour);
  const suffixeSaison = saison ? ` (${saison})` : "";

  if (!cal || !cal.mois || cal.mois.length === 0) {
    return `${prefixeJour}${ere} ${d.an}, jour solaire n° ${d.jour}${suffixeSaison}${heureTxt}`;
  }

  let reste = d.jour;
  for (const m of cal.mois) {
    if (reste <= m.longueur) {
      return `${prefixeJour}${m.nom} ${reste}, ${ere} ${d.an}${suffixeSaison}${heureTxt}`;
    }
    reste -= m.longueur;
  }
  return `${prefixeJour}${ere} ${d.an}, jour solaire n° ${d.jour}${suffixeSaison}${heureTxt}`;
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
