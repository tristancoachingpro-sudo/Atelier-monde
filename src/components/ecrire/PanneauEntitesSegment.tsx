import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { db } from "@/db/db";
import type { Presence, RolePresence } from "@/types/scenes";
import { LABEL_TYPE, type TypeEntite } from "@/types/entites";

interface EnAttente {
  nom: string;
}

interface Props {
  presences: Presence[];
  enAttente: EnAttente[];
  onChangerRole: (entiteId: string, role: RolePresence) => void;
  onRetirer: (entiteId: string) => void;
  onResoudreCreation: (nom: string, type: TypeEntite) => void;
  onFermer: () => void;
}

const TYPES: TypeEntite[] = ["personnage", "lieu", "faction", "religion", "culture", "pouvoir", "objet", "espece", "axiome"];

export default function PanneauEntitesSegment({
  presences,
  enAttente,
  onChangerRole,
  onRetirer,
  onResoudreCreation,
  onFermer,
}: Props) {
  const navigate = useNavigate();
  const entites = useLiveQuery(
    () => db.entites.bulkGet(presences.map((p) => p.entiteId)),
    [presences.map((p) => p.entiteId).join(",")],
  );

  return (
    <>
      <div className="tiroir-fond" onClick={onFermer} />
      <div className="panneau-lateral">
        <div className="titre-h2">Entités du segment</div>

        {enAttente.length > 0 && (
          <div className="liste-simple" style={{ marginBottom: 16 }}>
            {enAttente.map((e) => (
              <div key={e.nom} className="carte-ui">
                <div style={{ marginBottom: 8 }}>
                  Nouvelle entité : <strong>{e.nom}</strong>
                </div>
                <div className="grille-2">
                  {TYPES.map((t) => (
                    <button key={t} className="bouton" onClick={() => onResoudreCreation(e.nom, t)}>
                      {LABEL_TYPE[t]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="liste-simple">
          {presences.length === 0 && enAttente.length === 0 && (
            <div className="texte-att">Aucune entité liée pour l'instant. Écris [[Nom]] dans le texte.</div>
          )}
          {presences.map((p) => {
            const ent = entites?.find((e) => e?.id === p.entiteId);
            return (
              <div key={p.entiteId} className="carte-ui ligne-entre">
                <span onClick={() => navigate(`/fiche/${p.entiteId}`)} style={{ cursor: "pointer" }}>
                  {ent?.nom ?? "…"}
                </span>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <button
                    className="bouton"
                    style={p.role === "present" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                    onClick={() => onChangerRole(p.entiteId, "present")}
                  >
                    présent
                  </button>
                  <button
                    className="bouton"
                    style={p.role === "mentionne" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                    onClick={() => onChangerRole(p.entiteId, "mentionne")}
                  >
                    mentionné
                  </button>
                  <button className="bouton-icone" onClick={() => onRetirer(p.entiteId)} aria-label="Retirer">
                    <X size={16} strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
