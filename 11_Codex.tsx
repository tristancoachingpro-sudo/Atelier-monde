import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import type { TypeEntite } from "@/types/entites";
import { estFantome } from "@/lib/entites";
import EntiteCliquable from "@/components/entite/EntiteCliquable";
import { useTypesEntite } from "@/hooks/useTypesEntite";

const FANTOMES = "__fantomes__" as const;

export default function Codex() {
  const { labelDe, ids: TYPES } = useTypesEntite();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [filtre, setFiltre] = useState<TypeEntite | "" | typeof FANTOMES>(
    params.get("fantomes") ? FANTOMES : "",
  );
  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const filtrees =
    filtre === FANTOMES ? entites.filter(estFantome) : filtre ? entites.filter((e) => e.type === filtre) : entites;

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
            {labelDe(t)}
          </button>
        ))}
        <button
          className="bouton"
          style={filtre === FANTOMES ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          onClick={() => setFiltre(FANTOMES)}
        >
          👻 Fantômes
        </button>
      </div>

      {filtre === FANTOMES && (
        <p className="texte-att" style={{ marginBottom: 16 }}>
          Rien que des noms, pour l'instant : à étoffer un soir où l'envie vient, jamais une
          obligation.
        </p>
      )}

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
              <span className="texte-att">{labelDe(e.type)}</span>
            </EntiteCliquable>
          ))}
        {filtrees.length === 0 && <div className="texte-att">Rien pour l'instant.</div>}
      </div>
    </div>
  );
}
