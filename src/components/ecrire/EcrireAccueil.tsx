import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Feather, PenLine } from "lucide-react";
import { db } from "@/db/db";
import { estBrouillon } from "@/types/scenes";

export default function EcrireAccueil() {
  const navigate = useNavigate();
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive && a.statut === "en cours").toArray(), []) ?? [];

  const derniereScene = [...scenes].sort((a, b) => b.modifieLe.localeCompare(a.modifieLe))[0];
  const brouillons = scenes.filter(estBrouillon).sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Feather size={26} strokeWidth={1.6} />
        Écrire
      </h1>

      {derniereScene ? (
        <div className="carte-ui" style={{ marginBottom: 20, cursor: "pointer" }} onClick={() => navigate(`/ecrire/${derniereScene.id}`)}>
          <div className="texte-att">Reprendre</div>
          <div style={{ fontFamily: "var(--police-titre)", fontSize: "1.2rem" }}>{derniereScene.titre}</div>
        </div>
      ) : (
        <div className="carte-ui" style={{ marginBottom: 20, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }} onClick={() => navigate("/ecrire/nouvelle")}>
          <PenLine size={18} />
          Page blanche. Commence à écrire.
        </div>
      )}

      <button className="bouton bouton-accent" style={{ marginBottom: 20 }} onClick={() => navigate("/ecrire/nouvelle")}>
        <PenLine size={16} />
        Nouvelle scène
      </button>

      {brouillons.length > 0 && (
        <>
          <div className="titre-h2">Brouillons</div>
          <div className="liste-simple" style={{ marginBottom: 20 }}>
            {brouillons.map((s) => (
              <div key={s.id} className="carte-ui" style={{ cursor: "pointer" }} onClick={() => navigate(`/ecrire/${s.id}`)}>
                {s.titre || "Sans titre"}
              </div>
            ))}
          </div>
        </>
      )}

      {arcs.length > 0 && (
        <>
          <div className="titre-h2">Arcs en cours</div>
          <div className="liste-simple">
            {arcs.map((a) => (
              <div key={a.id} className="carte-ui">
                {a.titre}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
