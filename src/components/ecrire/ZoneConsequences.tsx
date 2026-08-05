import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, X } from "lucide-react";
import { db } from "@/db/db";
import type { Presence } from "@/types/scenes";
import type { DateJeu } from "@/types/temps";
import { genId, maintenant } from "@/lib/id";
import { controlerApplicationRetroactive } from "@/lib/controles";
import { ajouterJours } from "@/lib/etats";
import { normaliser } from "@/lib/normaliser";
import { formaterDate } from "@/lib/calendrier";
import SelecteurDateJeu from "@/components/temps/SelecteurDateJeu";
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
  const [rechercheCible, setRechercheCible] = useState("");
  const [note, setNote] = useState("");
  const [dateFin, setDateFin] = useState<DateJeu | undefined>(undefined);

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
  const qCible = normaliser(rechercheCible);
  const ciblesFiltrees = qCible ? ciblesPossibles.filter((c) => normaliser(c.nom).includes(qCible)) : ciblesPossibles;

  const defChoisie = defs.find((d) => d.id === etatDefId);
  const suggestionFin =
    defChoisie?.dureeParDefaut && date && !dateFin ? ajouterJours(undefined, date, defChoisie.dureeParDefaut) : undefined;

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
      dateFin: dateFin ?? suggestionFin,
      note: note.trim() || undefined,
      actif: true,
      creeLe: maintenant(),
    });
    setEtatDefId("");
    setCibleId("");
    setRechercheCible("");
    setNote("");
    setDateFin(undefined);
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
        <div style={{ flex: 1, minWidth: 120, position: "relative" }}>
          <input
            aria-label="Cible"
            className="champ"
            placeholder="Cible…"
            value={rechercheCible}
            onChange={(e) => {
              setRechercheCible(e.target.value);
              setCibleId("");
            }}
          />
          {rechercheCible && !cibleId && (
            <div
              className="liste-simple carte-ui"
              style={{ maxHeight: 140, overflowY: "auto", marginTop: 4, position: "absolute", zIndex: 5, width: "100%" }}
            >
              {ciblesFiltrees.map((c) => (
                <div
                  key={c.id}
                  className="arbre-noeud"
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setCibleId(c.id);
                    setRechercheCible(c.nom);
                  }}
                >
                  {c.nom}
                </div>
              ))}
              {ciblesFiltrees.length === 0 && <div className="texte-att">Aucune cible.</div>}
            </div>
          )}
        </div>
        <button className="bouton" onClick={ajouter} disabled={!etatDefId || !cibleId || !date}>
          Ajouter
        </button>
      </div>

      {etatDefId && (
        <div style={{ marginTop: 8 }}>
          <input
            className="champ"
            placeholder="Note (optionnelle)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={{ marginBottom: 6 }}
          />
          <SelecteurDateJeu valeur={dateFin} onChange={setDateFin} label="Fin (optionnelle)" />
          {suggestionFin && (
            <div className="texte-att" style={{ marginTop: 4 }}>
              Suggestion (durée par défaut) : {formaterDate(undefined, suggestionFin)}{" "}
              <button className="bouton" style={{ marginLeft: 4 }} onClick={() => setDateFin(suggestionFin)}>
                Utiliser
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
