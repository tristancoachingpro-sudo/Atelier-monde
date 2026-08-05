import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronDown, ChevronRight } from "lucide-react";
import { db } from "@/db/db";
import type { Entite } from "@/types/entites";
import StatLigne from "./StatLigne";

export default function StatsSection({ entite }: { entite: Entite }) {
  const defs = useLiveQuery(
    () => db.statDefinitions.filter((d) => !d.archive && d.sAppliqueA.includes(entite.type)).toArray(),
    [entite.type],
  ) ?? [];

  const groupes = new Map<string, typeof defs>();
  for (const d of defs) {
    const cat = d.categorie ?? "Autres";
    groupes.set(cat, [...(groupes.get(cat) ?? []), d]);
  }

  const [ouverts, setOuverts] = useState<Record<string, boolean>>({});

  if (defs.length === 0) return null;

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="titre-h2">Stats</div>
      {[...groupes.entries()].map(([cat, liste]) => (
        <div key={cat} style={{ marginBottom: 10 }}>
          <div
            className="ligne-entre"
            style={{ cursor: "pointer", padding: "6px 0" }}
            onClick={() => setOuverts((o) => ({ ...o, [cat]: !o[cat] }))}
          >
            <strong>{cat}</strong>
            {ouverts[cat] ? <ChevronDown size={16} strokeWidth={1.75} /> : <ChevronRight size={16} strokeWidth={1.75} />}
          </div>
          {ouverts[cat] && (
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
