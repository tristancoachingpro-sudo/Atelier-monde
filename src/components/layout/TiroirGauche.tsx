import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { Search, Settings, Archive, Table2, ListChecks } from "lucide-react";
import { db } from "@/db/db";
import type { Entite } from "@/types/entites";
import EntiteCliquable from "@/components/entite/EntiteCliquable";
import { ID_MONDE } from "@/lib/monde";

function NoeudArbre({ noeud, tousLieux, onFermer }: { noeud: Entite; tousLieux: Entite[]; onFermer: () => void }) {
  const navigate = useNavigate();
  const enfants = tousLieux.filter((e) => e.parentId === noeud.id);
  return (
    <div>
      <EntiteCliquable
        entite={noeud}
        className="arbre-noeud"
        onClic={() => {
          navigate(`/fiche/${noeud.id}`);
          onFermer();
        }}
      >
        <span>{noeud.nom}</span>
      </EntiteCliquable>
      {enfants.length > 0 && (
        <div className="arbre-enfants">
          {enfants.map((e) => (
            <NoeudArbre key={e.id} noeud={e} tousLieux={tousLieux} onFermer={onFermer} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function TiroirGauche({ onFermer }: { onFermer: () => void }) {
  const navigate = useNavigate();
  const lieux = useLiveQuery(() => db.entites.filter((e) => e.type === "lieu" && e.id !== ID_MONDE && !e.archive).toArray(), []) ?? [];
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive && a.statut === "en cours").toArray(), []) ?? [];
  const racines = lieux.filter((e) => !e.parentId || !lieux.some((p) => p.id === e.parentId));

  return (
    <>
      <div className="tiroir-fond" onClick={onFermer} />
      <div className="tiroir">
        <div
          className="champ"
          style={{ marginBottom: 16, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
          onClick={() => {
            navigate("/recherche");
            onFermer();
          }}
        >
          <Search size={16} strokeWidth={1.75} />
          Recherche globale…
        </div>

        <div className="titre-h2">Eirval</div>
        <div className="liste-simple" style={{ marginBottom: 20 }}>
          {racines.length === 0 && <div className="texte-att">Aucun lieu créé encore.</div>}
          {racines.map((r) => (
            <NoeudArbre key={r.id} noeud={r} tousLieux={lieux} onFermer={onFermer} />
          ))}
        </div>

        <div
          className="titre-h2"
          style={{ cursor: "pointer" }}
          onClick={() => {
            navigate("/arcs");
            onFermer();
          }}
        >
          Arcs en cours
        </div>
        <div className="liste-simple" style={{ marginBottom: 20 }}>
          {arcs.length === 0 && <div className="texte-att">Aucun arc en cours.</div>}
          {arcs.map((a) => (
            <div
              key={a.id}
              className="arbre-noeud"
              style={{ cursor: "pointer" }}
              onClick={() => {
                navigate("/arcs");
                onFermer();
              }}
            >
              {a.titre}
            </div>
          ))}
        </div>

        <div style={{ borderTop: "1px solid var(--bordure)", paddingTop: 12 }}>
          <div
            className="arbre-noeud"
            style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
            onClick={() => {
              navigate("/tableau");
              onFermer();
            }}
          >
            <Table2 size={15} strokeWidth={1.75} />
            Vue tableau
          </div>
          <div
            className="arbre-noeud"
            style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
            onClick={() => {
              navigate("/coherence");
              onFermer();
            }}
          >
            <ListChecks size={15} strokeWidth={1.75} />
            Cohérence
          </div>
          <div
            className="arbre-noeud"
            style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
            onClick={() => {
              navigate("/parametres");
              onFermer();
            }}
          >
            <Settings size={15} strokeWidth={1.75} />
            Paramètres
          </div>
          <div
            className="arbre-noeud"
            style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
            onClick={() => {
              navigate("/archives");
              onFermer();
            }}
          >
            <Archive size={15} strokeWidth={1.75} />
            Archives
          </div>
        </div>
      </div>
    </>
  );
}
