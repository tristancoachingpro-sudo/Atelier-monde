import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, X } from "lucide-react";
import { db } from "@/db/db";
import type { Presence } from "@/types/scenes";
import type { DateJeu } from "@/types/temps";
import { genId, maintenant } from "@/lib/id";
import { controlerApplicationRetroactive } from "@/lib/controles";
import type { Refus } from "@/types/refus";

interface Props {
  sceneId: string;
  segmentOrdre: number;
  lieuId?: string;
  date?: DateJeu;
  presences: Presence[];
  onRefus: (refus: Refus) => void;
}

export default function ZoneConsequences({ sceneId, segmentOrdre, lieuId, date, presences, onRefus }: Props) {
  const [etatDefId, setEtatDefId] = useState("");
  const [cibleId, setCibleId] = useState("");

  const defs = useLiveQuery(() => db.etatDefinitions.filter((d) => !d.archive).toArray(), []) ?? [];
  const appliques = useLiveQuery(
    () => db.etatAppliques.where("sceneId").equals(sceneId).and((a) => a.segmentOrdre === segmentOrdre).toArray(),
    [sceneId, segmentOrdre],
  ) ?? [];
  const entitesSegment = useLiveQuery(() => db.entites.bulkGet(presences.map((p) => p.entiteId)), [
    presences.map((p) => p.entiteId).join(","),
  ]);

  const ciblesPossibles = [
    ...(entitesSegment?.filter((e): e is NonNullable<typeof e> => !!e) ?? []),
    ...(lieuId ? [{ id: lieuId, nom: "(ce lieu)" }] : []),
  ];

  async function ajouter() {
    if (!etatDefId || !cibleId || !date) return;
    const def = defs.find((d) => d.id === etatDefId);
    if (!def) return;

    const refus = await controlerApplicationRetroactive(cibleId, date, def.rendImpossible, { sceneId, segmentOrdre });
    if (refus) {
      onRefus(refus);
      return;
    }

    await db.etatAppliques.add({
      id: genId(),
      etatDefId,
      cibleId,
      sceneId,
      segmentOrdre,
      dateDebut: date,
      note: undefined,
      actif: true,
      creeLe: maintenant(),
    });
    setEtatDefId("");
    setCibleId("");
  }

  async function supprimer(id: string) {
    await db.etatAppliques.delete(id);
  }

  return (
    <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--bordure)" }}>
      <div className="texte-att" style={{ marginBottom: 8 }}>
        Conséquences
      </div>

      <div className="liste-simple" style={{ marginBottom: 8 }}>
        {appliques.map((a) => {
          const def = defs.find((d) => d.id === a.etatDefId);
          const cible = ciblesPossibles.find((c) => c.id === a.cibleId);
          return (
            <div key={a.id} className="pastille" style={{ justifyContent: "space-between" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                {def?.symbole} {def?.nom} <ArrowRight size={12} strokeWidth={1.75} /> {cible?.nom ?? "?"}
              </span>
              <button className="bouton-icone" style={{ width: 24, height: 24 }} onClick={() => supprimer(a.id)} aria-label="Supprimer">
                <X size={13} strokeWidth={1.75} />
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <select aria-label="État" className="champ" style={{ flex: 1, minWidth: 120 }} value={etatDefId} onChange={(e) => setEtatDefId(e.target.value)}>
          <option value="">État…</option>
          {defs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nom}
            </option>
          ))}
        </select>
        <select aria-label="Cible" className="champ" style={{ flex: 1, minWidth: 120 }} value={cibleId} onChange={(e) => setCibleId(e.target.value)}>
          <option value="">Cible…</option>
          {ciblesPossibles.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nom}
            </option>
          ))}
        </select>
        <button className="bouton" onClick={ajouter} disabled={!etatDefId || !cibleId || !date}>
          Ajouter
        </button>
      </div>
    </div>
  );
}
