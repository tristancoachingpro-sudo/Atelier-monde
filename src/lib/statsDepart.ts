import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { TypeEntite } from "@/types/entites";

/** Paliers génériques, volontairement simples : l'utilisateur les renomme et les étend ensuite. */
const PALIERS_GENERIQUES = [
  { nom: "Négligeable", min: 0, max: 2 },
  { nom: "Faible", min: 2, max: 4 },
  { nom: "Moyen", min: 4, max: 6 },
  { nom: "Fort", min: 6, max: 8 },
  { nom: "Exceptionnel", min: 8, max: 10 },
  { nom: "Légendaire", min: 10, max: 12 },
];

interface StatDepart {
  nom: string;
  categorie: string;
  sAppliqueA: TypeEntite[];
}

const JEU_DE_DEPART: StatDepart[] = [
  { nom: "Force", categorie: "Physique", sAppliqueA: ["personnage", "espece"] },
  { nom: "Vitesse", categorie: "Physique", sAppliqueA: ["personnage", "espece"] },
  { nom: "Endurance", categorie: "Physique", sAppliqueA: ["personnage", "espece"] },
  { nom: "Intelligence", categorie: "Mental", sAppliqueA: ["personnage", "espece"] },
  { nom: "Volonté", categorie: "Mental", sAppliqueA: ["personnage", "espece"] },
  { nom: "Perception", categorie: "Mental", sAppliqueA: ["personnage", "espece"] },
  { nom: "Charisme", categorie: "Social", sAppliqueA: ["personnage", "faction"] },
  { nom: "Influence", categorie: "Social", sAppliqueA: ["personnage", "faction"] },
  { nom: "Puissance", categorie: "Général", sAppliqueA: ["pouvoir", "objet"] },
];

/** Crée un jeu de stats de départ. Déclenché uniquement par une action explicite de l'utilisateur. */
export async function creerJeuDeStatsDepart(): Promise<number> {
  const existantes = await db.statDefinitions.filter((s) => !s.archive).toArray();
  const dejaLa = new Set(existantes.map((s) => s.nom.toLowerCase()));
  const now = maintenant();

  const aCreer = JEU_DE_DEPART.filter((s) => !dejaLa.has(s.nom.toLowerCase()));
  if (aCreer.length === 0) return 0;

  await db.statDefinitions.bulkAdd(
    aCreer.map((s) => ({
      id: genId(),
      nom: s.nom,
      categorie: s.categorie,
      sAppliqueA: s.sAppliqueA,
      quantifiee: true,
      uniteBase: undefined,
      paliers: PALIERS_GENERIQUES.map((p, i) => ({ id: genId(), ordre: i, nom: p.nom, min: p.min, max: p.max })),
      archive: false,
      creeLe: now,
      modifieLe: now,
    })),
  );

  return aCreer.length;
}
