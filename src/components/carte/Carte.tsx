import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { calculerLayout, tailleNoeud } from "@/lib/carteLayout";
import { habitantsActuels } from "@/lib/position";

const COULEUR_NIVEAU: Record<string, string> = {
  galaxie: "#c96a8f",
  systeme: "#c9a86a",
  planete: "#6a8fc9",
  region: "#6ac98f",
  ville: "#c9c96a",
  lieu: "#8f6ac9",
};

export default function Carte() {
  const navigate = useNavigate();
  const lieux = useLiveQuery(() => db.entites.filter((e) => e.type === "lieu" && !e.archive).toArray(), []) ?? [];
  const [zoom, setZoom] = useState(1);
  const [habitantsParLieu, setHabitantsParLieu] = useState<Record<string, number>>({});

  const noeuds = useMemo(() => calculerLayout(lieux), [lieux]);
  const idsKey = lieux.map((l) => l.id).join(",");

  useEffect(() => {
    (async () => {
      const map: Record<string, number> = {};
      for (const l of lieux) {
        map[l.id] = (await habitantsActuels(l.id)).length;
      }
      setHabitantsParLieu(map);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  if (lieux.length === 0) {
    return (
      <div className="ecran conteneur">
        <h1 className="titre-h1">Carte</h1>
        <div className="texte-att">Aucun lieu créé. La carte se dessine toute seule dès que l'arbre existe.</div>
      </div>
    );
  }

  const parId = new Map(noeuds.map((n) => [n.entite.id, n]));
  const largeur = Math.max(400, (Math.max(...noeuds.map((n) => n.x)) + 100) * zoom);
  const hauteur = Math.max(300, (Math.max(...noeuds.map((n) => n.y)) + 100) * zoom);

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Carte</h1>
      <input type="range" min={0.4} max={2.5} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: "100%", marginBottom: 12 }} />
      <div className="scroll-x" style={{ background: "var(--fond-eleve)", borderRadius: 12, border: "1px solid var(--bordure)" }}>
        <svg width={largeur} height={hauteur}>
          <g transform={`scale(${zoom}) translate(50,50)`}>
            {noeuds.map((n) => {
              if (!n.entite.parentId) return null;
              const parent = parId.get(n.entite.parentId);
              if (!parent) return null;
              return <line key={`l-${n.entite.id}`} x1={parent.x} y1={parent.y} x2={n.x} y2={n.y} stroke="var(--bordure)" />;
            })}
            {noeuds.map((n) => (
              <g key={n.entite.id} transform={`translate(${n.x},${n.y})`} onClick={() => navigate(`/fiche/${n.entite.id}`)} style={{ cursor: "pointer" }}>
                <circle r={tailleNoeud(n.entite.niveau)} fill={COULEUR_NIVEAU[n.entite.niveau ?? "lieu"]} />
                <text y={-tailleNoeud(n.entite.niveau) - 4} fontSize={11} fill="var(--texte)" textAnchor="middle">
                  {n.entite.nom}
                </text>
                {habitantsParLieu[n.entite.id] > 0 && (
                  <text y={tailleNoeud(n.entite.niveau) + 12} fontSize={9} fill="var(--accent)" textAnchor="middle">
                    ⚑ {habitantsParLieu[n.entite.id]}
                  </text>
                )}
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}
