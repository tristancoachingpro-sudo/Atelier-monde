import type { PartRoue } from "@/types/roue";
import { sommeMicro, microVersPourcent } from "@/types/roue";

export interface PartAffichage {
  part: PartRoue;
  angleDebut: number;
  angleFin: number;
  pourcentReel: number;
}

const ANGLE_MIN = 3;

/** Calcule les angles d'affichage : épaisseur visuelle minimale pour les parts minuscules,
 * la vraie probabilité reste intacte dans le tirage (§8.3). */
export function calculerAnglesAffichage(parts: PartRoue[]): PartAffichage[] {
  if (parts.length === 0) return [];
  const total = sommeMicro(parts);
  if (total <= 0n) return [];

  const angleMinEff = parts.length * ANGLE_MIN > 360 ? 360 / parts.length : ANGLE_MIN;

  const bruts = parts.map((p) => (Number(p.poidsMicro) / Number(total)) * 360);
  const petites = bruts.map((a) => a < angleMinEff);
  const reserve = petites.filter(Boolean).length * angleMinEff;
  const restant = 360 - reserve;
  const sommeGrandes = bruts.reduce((acc, a, i) => (petites[i] ? acc : acc + a), 0);

  let curseur = 0;
  return parts.map((p, i) => {
    const angle = petites[i] ? angleMinEff : sommeGrandes > 0 ? (bruts[i] / sommeGrandes) * restant : 0;
    const angleDebut = curseur;
    const angleFin = curseur + angle;
    curseur = angleFin;
    return { part: p, angleDebut, angleFin, pourcentReel: microVersPourcent(p.poidsMicro) };
  });
}

export function angleVersPart(affichages: PartAffichage[], angle: number): PartAffichage | undefined {
  const a = ((angle % 360) + 360) % 360;
  return affichages.find((pa) => a >= pa.angleDebut && a < pa.angleFin) ?? affichages[affichages.length - 1];
}

export function polaireVersCartesien(cx: number, cy: number, rayon: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + rayon * Math.cos(rad), y: cy + rayon * Math.sin(rad) };
}

export function pathSecteur(cx: number, cy: number, rayon: number, angleDebut: number, angleFin: number): string {
  const debut = polaireVersCartesien(cx, cy, rayon, angleFin);
  const fin = polaireVersCartesien(cx, cy, rayon, angleDebut);
  const grandArc = angleFin - angleDebut <= 180 ? 0 : 1;
  return `M ${cx} ${cy} L ${debut.x} ${debut.y} A ${rayon} ${rayon} 0 ${grandArc} 0 ${fin.x} ${fin.y} Z`;
}
