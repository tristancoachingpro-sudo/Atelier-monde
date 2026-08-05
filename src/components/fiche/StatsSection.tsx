import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronDown, ChevronRight } from "lucide-react";
import { db } from "@/db/db";
import type { Entite } from "@/types/entites";
import StatLigne from "./StatLigne";
import { useTypesEntite } from "@/hooks/useTypesEntite";

export default function StatsSection({ entite }: { entite: Entite }) {
  const { labelDe } = useTypesEntite();
  const defs = useLiveQuery(
    () => db.statDefinitions.filter((d) => !d.archive && d.sAppliqueA.includes(entite.type)).toArray(),
    [entite.type],
  ) ?? [];

  const groupes = new Map<string, typeof defs>();
  for (const d of defs) {
    const cat = d.categorie ?? "Général";
    groupes.set(cat, [...(groupes.get(cat) ?? []), d]);
  }

  // dépliées par défaut : les stats sont le cœur d'une fiche, pas un détail caché
  const [replies, setReplies] = useState<Record<string, boolean>>({});

  if (defs.length === 0) {
    return (
      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Stats</div>
        <div className="texte-att">
          Aucune stat ne s'applique au type « {labelDe(entite.type)} » pour l'instant.{" "}
          <Link to="/parametres/stats">Créer une stat</Link> (Force, Vitesse, Intelligence…) et définir
          ses paliers.
        </div>
      </div>
    );
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="ligne-entre" style={{ marginBottom: 8 }}>
        <div className="titre-h2" style={{ margin: 0 }}>
          Stats
        </div>
        <Link to="/parametres/stats" className="texte-att" style={{ fontSize: "0.8rem" }}>
          Gérer les stats
        </Link>
      </div>

      {[...groupes.entries()].map(([cat, liste]) => (
        <div key={cat} style={{ marginBottom: 10 }}>
          <div
            className="ligne-entre"
            style={{ cursor: "pointer", padding: "6px 0" }}
            onClick={() => setReplies((o) => ({ ...o, [cat]: !o[cat] }))}
          >
            <strong>{cat}</strong>
            {replies[cat] ? <ChevronRight size={16} strokeWidth={1.75} /> : <ChevronDown size={16} strokeWidth={1.75} />}
          </div>
          {!replies[cat] && (
            <div style={{ paddingLeft: 4 }}>
              {liste.map((d) => (
                <StatLigne key={d.id} entite={entite} def={d} />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
