import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ArrowLeft, ArrowLeftRight, Plus } from "lucide-react";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import { useAppuiLong } from "@/hooks/useAppuiLong";
import SelecteurEntite from "@/components/entite/SelecteurEntite";
import { EditeurValeur } from "@/components/fiche/ChampReviseur";
import { formaterPourAffichage } from "@/lib/valeursChamp";
import type { Relation, Orientation, TypeRelationDefinition } from "@/types/relations";
import type { Entite } from "@/types/entites";

function ChampsRelation({
  typeDef,
  champs,
  onChange,
}: {
  typeDef: TypeRelationDefinition;
  champs: Record<string, string>;
  onChange: (champs: Record<string, string>) => void;
}) {
  return (
    <div style={{ marginBottom: 6 }}>
      {typeDef.champs.map((c) => (
        <div key={c.id} style={{ marginBottom: 8 }}>
          <div className="texte-att" style={{ marginBottom: 4 }}>
            {c.nom}
          </div>
          <EditeurValeur
            type={c.typeChamp}
            options={c.options}
            unite={c.unite}
            brut={champs[c.id] ?? ""}
            onChange={(brut) => onChange({ ...champs, [c.id]: brut })}
          />
        </div>
      ))}
    </div>
  );
}

interface PastilleProps {
  relation: Relation;
  entiteId: string;
  autre: Entite | undefined;
  typesRelation: TypeRelationDefinition[];
  onNaviguer: () => void;
}

function RelationPastille({ relation, entiteId, autre, typesRelation, onNaviguer }: PastilleProps) {
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [mode, setMode] = useState<"menu" | "modifier">("menu");
  const [type, setType] = useState(relation.type);
  const [orientation, setOrientation] = useState<Orientation>(relation.orientation);
  const [note, setNote] = useState(relation.note ?? "");
  const [champs, setChamps] = useState<Record<string, string>>(relation.champs ?? {});
  const appuiLong = useAppuiLong(() => {
    setMenuOuvert(true);
    setMode("menu");
  });

  const typeDef = typesRelation.find((d) => d.id === relation.typeDefId);
  const IconeFleche =
    relation.orientation === "uni" ? (relation.sourceId === entiteId ? ArrowRight : ArrowLeft) : ArrowLeftRight;

  async function enregistrer() {
    if (!type.trim()) return;
    await db.relations.update(relation.id, {
      type: type.trim(),
      orientation,
      note: note.trim() || undefined,
      champs: typeDef ? champs : undefined,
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
      {typeDef && relation.champs && (
        <div className="texte-att" style={{ marginTop: 2, marginLeft: 4 }}>
          {typeDef.champs
            .map((c) => {
              const brut = relation.champs?.[c.id];
              if (!brut) return null;
              const affiche = formaterPourAffichage(c, brut);
              return affiche ? `${c.nom} : ${affiche}` : null;
            })
            .filter(Boolean)
            .join(" · ")}
        </div>
      )}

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
                {typeDef && <ChampsRelation typeDef={typeDef} champs={champs} onChange={setChamps} />}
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
  const entite = useLiveQuery(() => db.entites.get(entiteId), [entiteId]);
  const relations = useLiveQuery(
    () => db.relations.filter((r) => r.sourceId === entiteId || r.cibleId === entiteId).toArray(),
    [entiteId],
  ) ?? [];
  const autresIds = relations.map((r) => (r.sourceId === entiteId ? r.cibleId : r.sourceId));
  const autres = useLiveQuery(() => db.entites.bulkGet(autresIds), [autresIds.join(",")]);
  const typesRelation =
    useLiveQuery(() => db.typeRelationDefinitions.filter((d) => !d.archive).toArray(), []) ?? [];
  const typesRelationApplicables = entite ? typesRelation.filter((d) => d.sAppliqueA.includes(entite.type)) : [];

  const [ajout, setAjout] = useState(false);
  const [cibleId, setCibleId] = useState("");
  const [type, setType] = useState("");
  const [orientation, setOrientation] = useState<Orientation>("bi");
  const [typeDefId, setTypeDefId] = useState("");
  const [champs, setChamps] = useState<Record<string, string>>({});

  const typeDefChoisi = typesRelationApplicables.find((d) => d.id === typeDefId);

  function choisirTypeDef(d: (typeof typesRelationApplicables)[number] | null) {
    if (!d) {
      setTypeDefId("");
      return;
    }
    setTypeDefId(d.id);
    setType(d.nom);
    setOrientation(d.orientationParDefaut);
    setChamps({});
  }

  async function ajouter() {
    if (!cibleId || !type.trim()) return;
    await db.relations.add({
      id: genId(),
      sourceId: entiteId,
      cibleId,
      type: type.trim(),
      orientation,
      typeDefId: typeDefId || undefined,
      champs: typeDefChoisi ? champs : undefined,
      creeLe: maintenant(),
    });
    setAjout(false);
    setCibleId("");
    setType("");
    setTypeDefId("");
    setChamps({});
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
          <div className="champ" style={{ marginBottom: 6, padding: 8 }}>
            <SelecteurEntite valeur={cibleId} onChoisir={setCibleId} exclureIds={[entiteId]} />
          </div>

          {typesRelationApplicables.length > 0 && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
              <button
                className="pastille"
                style={!typeDefId ? { border: "1px solid var(--accent)", color: "var(--accent)" } : { border: "1px solid transparent" }}
                onClick={() => choisirTypeDef(null)}
              >
                Libre
              </button>
              {typesRelationApplicables.map((d) => (
                <button
                  key={d.id}
                  className="pastille"
                  style={typeDefId === d.id ? { border: "1px solid var(--accent)", color: "var(--accent)" } : { border: "1px solid transparent" }}
                  onClick={() => choisirTypeDef(d)}
                >
                  {d.nom}
                </button>
              ))}
            </div>
          )}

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

          {typeDefChoisi && <ChampsRelation typeDef={typeDefChoisi} champs={champs} onChange={setChamps} />}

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
              typesRelation={typesRelation}
              onNaviguer={() => navigate(`/fiche/${autreId}`)}
            />
          );
        })}
      </div>
    </div>
  );
}
