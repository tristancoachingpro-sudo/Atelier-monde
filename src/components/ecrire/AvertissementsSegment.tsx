import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { TriangleAlert } from "lucide-react";
import { db } from "@/db/db";
import type { Scene, Segment } from "@/types/scenes";
import type { Avertissement } from "@/types/avertissements";
import { controlerSegment } from "@/lib/controles";
import { genId, maintenant } from "@/lib/id";

export default function AvertissementsSegment({ scene, segment }: { scene: Scene; segment: Segment }) {
  const [avertissements, setAvertissements] = useState<Avertissement[]>([]);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const ignores = useLiveQuery(() => db.avertissementsIgnores.toArray(), []) ?? [];
  const clesIgnorees = new Set(ignores.map((i) => i.cle));

  useEffect(() => {
    controlerSegment(scene, segment).then(({ avertissements }) => setAvertissements(avertissements));
  }, [scene, segment, segment.texte, segment.lieuId, segment.date, segment.presences]);

  const visibles = avertissements.filter((a) => !clesIgnorees.has(a.cle));
  if (visibles.length === 0) return null;

  async function ignorer(cle: string) {
    await db.avertissementsIgnores.put({ cle, creeLe: maintenant() });
    setOuvert(null);
  }

  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
      {visibles.map((a) => (
        <div key={a.cle} style={{ position: "relative" }}>
          <button className="pastille" style={{ color: "var(--accent)" }} onClick={() => setOuvert(ouvert === a.cle ? null : a.cle)}>
            <TriangleAlert size={13} strokeWidth={1.75} />
          </button>
          {ouvert === a.cle && (
            <div className="carte-ui" style={{ position: "absolute", zIndex: 20, width: 260, top: "110%" }}>
              <div style={{ marginBottom: 8 }}>{a.message}</div>
              <button className="bouton" onClick={() => ignorer(a.cle)}>
                Ignorer définitivement
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
