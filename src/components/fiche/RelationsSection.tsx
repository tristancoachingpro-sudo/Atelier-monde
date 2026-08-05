import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, ArrowLeftRight, Plus } from "lucide-react";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import { useAppuiLong } from "@/hooks/useAppuiLong";
import type { Relation, Orientation } from "@/types/relations";
import type { Entite } from "@/types/entites";

interface PastilleProps {
  relation: Relation;
  entiteId: string;
  autre: Entite | undefined;
  onNaviguer: () => void;
}

function RelationPastille({ relation, entiteId, autre, onNaviguer }: PastilleProps) {
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [mode, setMode] = useState<"menu" | "modifier">("menu");
  const [type, setType] = useState(relation.type);
  const [orientation, setOrientation] = useState<Orientation>(relation.orientation);
  const [note, setNote] = useState(relation.note ?? "");
  const appuiLong = useAppuiLong(() => {
    setMenuOuvert(true);
    setMode("menu");
  });

  const IconeFleche =
    relation.orientation === "uni" ? (relation.sourceId === entiteId ? ArrowRight : ArrowLeft) : ArrowLeftRight;

  async function enregistrer() {
    if (!type.trim()) return;
    await db.relations.update(relation.id, {
      type: type.trim(),
      orientation,
      note: note.trim() || undefined,
    });
    setMenuOuvert(false);
  }

  async function supprimer() {
    await db.relations.delete(relation.id);
    setMenuOuvert(false);
  }

  return (
    <div>
      <div
        className="pastille"
        style={{ cursor: "pointer" }}
        onClick={() => {
          if (appuiLong.aDeclenche()) return;
          onNaviguer();
        }}
        {...appuiLong.handlers}
      >
        {relation.type} <IconeFleche size={12} strokeWidth={1.75} /> {autre?.nom ?? "…"}
      </div>
      {relation.note && <div className="texte-att" style={{ marginTop: 2, marginLeft: 4 }}>{relation.note}</div>}

      {menuOuvert && (
        <>
          <div className="tiroir-fond" onClick={() => setMenuOuvert(false)} />
          <div className="feuille-basse">
            {mode === "menu" && (
              <div className="liste-simple">
                <div style={{ marginBottom: 8 }}>
                  {relation.type} <IconeFleche size={12} strokeWidth={1.75} /> {autre?.nom ?? "…"}
                </div>
                <button className="bouton" onClick={() => setMode("modifier")}>
                  Modifier
                </button>
                <button className="bouton" style={{ color: "var(--rouge)" }} onClick={supprimer}>
                  Supprimer
                </button>
                <button className="bouton" onClick={() => setMenuOuvert(false)}>
                  Fermer
                </button>
              </div>
            )}
            {mode === "modifier" && (
              <div>
                <input
                  className="champ"
                  placeholder="Type (allié, rival, famille…)"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  style={{ marginBottom: 6 }}
                />
                <select
                  className="champ"
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as Orientation)}
                  style={{ marginBottom: 6 }}
                >
                  <option value="bi">Bidirectionnelle</option>
                  <option value="uni">Unidirectionnelle</option>
                </select>
                <textarea
                  className="champ"
                  placeholder="Note (optionnelle)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  style={{ marginBottom: 6 }}
                />
                <div className="ligne-entre">
                  <button className="bouton" onClick={() => setMode("menu")}>
                    Retour
                  </button>
                  <button className="bouton bouton-accent" onClick={enregistrer} disabled={!type.trim()}>
                    Enregistrer
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function RelationsSection({ entiteId }: { entiteId: string }) {
  const navigate = useNavigate();
  const relations = useLiveQuery(
    () => db.relations.filter((r) => r.sourceId === entiteId || r.cibleId === entiteId).toArray(),
    [entiteId],
  ) ?? [];
  const autresIds = relations.map((r) => (r.sourceId === entiteId ? r.cibleId : r.sourceId));
  const autres = useLiveQuery(() => db.entites.bulkGet(autresIds), [autresIds.join(",")]);

  const [ajout, setAjout] = useState(false);
  const [cibleId, setCibleId] = useState("");
  const [type, setType] = useState("");
  const [orientation, setOrientation] = useState<Orientation>("bi");
  const toutesEntites = useLiveQuery(() => db.entites.filter((e) => !e.archive && e.id !== entiteId).toArray(), [entiteId]) ?? [];

  async function ajouter() {
    if (!cibleId || !type.trim()) return;
    await db.relations.add({
      id: genId(),
      sourceId: entiteId,
      cibleId,
      type: type.trim(),
      orientation,
      creeLe: maintenant(),
    });
    setAjout(false);
    setCibleId("");
    setType("");
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="ligne-entre">
        <div className="titre-h2">Relations</div>
        <button className="bouton" onClick={() => setAjout((a) => !a)}>
          <Plus size={14} strokeWidth={1.75} />
          Relation
        </button>
      </div>

      {ajout && (
        <div style={{ marginBottom: 12 }}>
          <select className="champ" style={{ marginBottom: 6 }} value={cibleId} onChange={(e) => setCibleId(e.target.value)}>
            <option value="">Choisir une entité…</option>
            {toutesEntites.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nom}
              </option>
            ))}
          </select>
          <input
            className="champ"
            placeholder="Type (allié, rival, famille…)"
            value={type}
            onChange={(e) => setType(e.target.value)}
            style={{ marginBottom: 6 }}
          />
          <select className="champ" value={orientation} onChange={(e) => setOrientation(e.target.value as Orientation)} style={{ marginBottom: 6 }}>
            <option value="bi">Bidirectionnelle</option>
            <option value="uni">Unidirectionnelle</option>
          </select>
          <button className="bouton bouton-accent" onClick={ajouter}>
            Ajouter
          </button>
        </div>
      )}

      <div className="liste-simple">
        {relations.length === 0 && <div className="texte-att">Aucune relation.</div>}
        {relations.map((r) => {
          const autreId = r.sourceId === entiteId ? r.cibleId : r.sourceId;
          const autre = autres?.find((a) => a?.id === autreId);
          return (
            <RelationPastille
              key={r.id}
              relation={r}
              entiteId={entiteId}
              autre={autre}
              onNaviguer={() => navigate(`/fiche/${autreId}`)}
            />
          );
        })}
      </div>
    </div>
  );
}
