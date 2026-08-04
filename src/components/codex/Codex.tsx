import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { LABEL_TYPE, type TypeEntite } from "@/types/entites";
import EntiteCliquable from "@/components/entite/EntiteCliquable";

const TYPES: TypeEntite[] = ["personnage", "lieu", "faction", "pouvoir", "objet", "espece", "axiome"];

export default function Codex() {
  const navigate = useNavigate();
  const [filtre, setFiltre] = useState<TypeEntite | "">("");
  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const filtrees = filtre ? entites.filter((e) => e.type === filtre) : entites;

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Codex</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        L'univers tel qu'il est, maintenant. Lecture seule.
      </p>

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

      <div className="liste-simple">
        {filtrees
          .sort((a, b) => a.nom.localeCompare(b.nom))
          .map((e) => (
            <EntiteCliquable
              key={e.id}
              entite={e}
              className="carte-ui ligne-entre"
              style={{ cursor: "pointer" }}
              onClic={() => navigate(`/codex/${e.id}`)}
            >
              <span>{e.nom}</span>
              <span className="texte-att">{LABEL_TYPE[e.type]}</span>
            </EntiteCliquable>
          ))}
        {filtrees.length === 0 && <div className="texte-att">Rien pour l'instant.</div>}
      </div>
    </div>
  );
}
