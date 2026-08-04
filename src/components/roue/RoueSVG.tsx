import { calculerAnglesAffichage, pathSecteur, polaireVersCartesien } from "@/lib/roueLayout";
import type { PartRoue } from "@/types/roue";

const COULEURS = ["#c9a86a", "#6a8fc9", "#c96a8f", "#6ac98f", "#c9a06a", "#8f6ac9", "#c9c96a", "#6ac9c0"];

export default function RoueSVG({ parts, taille = 280 }: { parts: PartRoue[]; taille?: number }) {
  const cx = taille / 2;
  const cy = taille / 2;
  const rayon = taille / 2 - 4;
  const affichages = calculerAnglesAffichage(parts);

  return (
    <svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`}>
      <circle cx={cx} cy={cy} r={rayon} fill="var(--fond)" stroke="var(--bordure)" />
      {affichages.map((pa, i) => (
        <path key={pa.part.id} d={pathSecteur(cx, cy, rayon, pa.angleDebut, pa.angleFin)} fill={COULEURS[i % COULEURS.length]} stroke="var(--fond)" strokeWidth={1} />
      ))}
      {affichages.map((pa) => {
        const milieu = (pa.angleDebut + pa.angleFin) / 2;
        const pos = polaireVersCartesien(cx, cy, rayon * 0.65, milieu);
        return (
          <text
            key={pa.part.id + "-label"}
            x={pos.x}
            y={pos.y}
            fill="#14140f"
            fontSize={10}
            textAnchor="middle"
            dominantBaseline="middle"
            transform={`rotate(${milieu}, ${pos.x}, ${pos.y})`}
          >
            {pa.part.libelle.length > 14 ? pa.part.libelle.slice(0, 13) + "…" : pa.part.libelle}
          </text>
        );
      })}
      <circle cx={cx} cy={cy} r={6} fill="var(--accent)" />
    </svg>
  );
}
