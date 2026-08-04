import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { LABEL_TYPE, type TypeEntite } from "@/types/entites";
import EntiteCliquable from "@/components/entite/EntiteCliquable";

const TYPES: TypeEntite[] = ["personnage", "lieu", "faction", "pouvoir", "objet", "espece", "axiome"];

export default function Recherche() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [filtre, setFiltre] = useState<TypeEntite | "">("");

  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];

  const ql = q.trim().toLowerCase();
  const entitesTrouvees = ql
    ? entites.filter(
        (e) =>
          (!filtre || e.type === filtre) &&
          (e.nom.toLowerCase().includes(ql) || e.alias.some((a) => a.toLowerCase().includes(ql))),
      )
    : [];
  const scenesTrouvees = ql
    ? scenes.filter(
        (s) =>
          s.titre.toLowerCase().includes(ql) || s.segments.some((seg) => seg.texte.toLowerCase().includes(ql)),
      )
    : [];

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Recherche</h1>
      <input className="champ" autoFocus placeholder="Chercher…" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} />

      <div className="grille-2" style={{ marginBottom: 16 }}>
        <button className="bouton" style={!filtre ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => setFiltre("")}>
          Tout
        </button>
        {TYPES.map((t) => (
          <button key={t} className="bouton" style={filtre === t ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => setFiltre(t)}>
            {LABEL_TYPE[t]}
          </button>
        ))}
      </div>

      {ql && (
        <>
          <div className="titre-h2">Entités</div>
          <div className="liste-simple" style={{ marginBottom: 16 }}>
            {entitesTrouvees.map((e) => (
              <EntiteCliquable
                key={e.id}
                entite={e}
                className="carte-ui"
                style={{ cursor: "pointer" }}
                onClic={() => navigate(`/fiche/${e.id}`)}
              >
                {e.nom} <span className="texte-att">— {LABEL_TYPE[e.type]}</span>
              </EntiteCliquable>
            ))}
            {entitesTrouvees.length === 0 && <div className="texte-att">Aucune entité.</div>}
          </div>

          <div className="titre-h2">Scènes</div>
          <div className="liste-simple">
            {scenesTrouvees.map((s) => (
              <div key={s.id} className="carte-ui" style={{ cursor: "pointer" }} onClick={() => navigate(`/ecrire/${s.id}`)}>
                {s.titre}
              </div>
            ))}
            {scenesTrouvees.length === 0 && <div className="texte-att">Aucune scène.</div>}
          </div>
        </>
      )}
    </div>
  );
}
