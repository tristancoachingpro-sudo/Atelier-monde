import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X } from "lucide-react";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { TypeEntite } from "@/types/entites";
import type { TypeRelationDefinition, ChampTypeRelation, Orientation } from "@/types/relations";
import type { TypeChamp } from "@/types/sections";
import { useTypesEntite } from "@/hooks/useTypesEntite";

const LABELS_TYPE_CHAMP: Record<TypeChamp, string> = {
  texte: "Texte",
  date: "Date",
  nombre: "Nombre",
  choix: "Choix",
  booleen: "Booléen",
  couleur: "Couleur",
  liste: "Liste",
};
const TYPES_CHAMP: TypeChamp[] = ["texte", "date", "nombre", "choix", "booleen", "couleur", "liste"];

export default function TypesRelationParam() {
  const defs = useLiveQuery(() => db.typeRelationDefinitions.filter((d) => !d.archive).toArray(), []) ?? [];
  const [creation, setCreation] = useState(false);

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Types de relation</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        Accroche des champs typés à une relation (durée, volume, danger…) sans avoir besoin de créer un
        type d'entité artificiel. Sans type choisi, une relation reste en texte libre comme avant.
      </p>

      <button className="bouton bouton-accent" style={{ marginBottom: 16 }} onClick={() => setCreation(true)}>
        + Nouveau type de relation
      </button>

      {creation && <EditeurTypeRelation onFermer={() => setCreation(false)} />}

      <div className="liste-simple">
        {defs.length === 0 && <div className="texte-att">Aucun type de relation défini pour l'instant.</div>}
        {defs.map((d) => (
          <LigneTypeRelation key={d.id} def={d} />
        ))}
      </div>
    </div>
  );
}

function LigneTypeRelation({ def }: { def: TypeRelationDefinition }) {
  const { labelDe } = useTypesEntite();
  const [edition, setEdition] = useState(false);
  if (edition) return <EditeurTypeRelation existant={def} onFermer={() => setEdition(false)} />;
  return (
    <div className="carte-ui" style={{ cursor: "pointer" }} onClick={() => setEdition(true)}>
      <div>{def.nom}</div>
      <div className="texte-att">
        {def.sAppliqueA.map(labelDe).join(", ") || "aucun type concerné"} · {def.champs.length} champ
        {def.champs.length > 1 ? "s" : ""}
      </div>
    </div>
  );
}

function EditeurTypeRelation({ existant, onFermer }: { existant?: TypeRelationDefinition; onFermer: () => void }) {
  const { labelDe, ids: TOUS_TYPES } = useTypesEntite();
  const [nom, setNom] = useState(existant?.nom ?? "");
  const [orientationParDefaut, setOrientationParDefaut] = useState<Orientation>(existant?.orientationParDefaut ?? "bi");
  const [sAppliqueA, setSAppliqueA] = useState<TypeEntite[]>(existant?.sAppliqueA ?? []);
  const [champs, setChamps] = useState<ChampTypeRelation[]>(existant?.champs ?? []);

  function toggleType(t: TypeEntite) {
    setSAppliqueA((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  function ajouterChamp() {
    setChamps([...champs, { id: genId(), nom: "", typeChamp: "texte" }]);
  }
  function modifierChamp(i: number, patch: Partial<ChampTypeRelation>) {
    setChamps(champs.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  }
  function supprimerChamp(i: number) {
    setChamps(champs.filter((_, idx) => idx !== i));
  }

  async function sauvegarder() {
    const now = maintenant();
    const propre = champs.filter((c) => c.nom.trim());
    if (existant) {
      await db.typeRelationDefinitions.update(existant.id, {
        nom,
        orientationParDefaut,
        sAppliqueA,
        champs: propre,
        modifieLe: now,
      });
    } else {
      await db.typeRelationDefinitions.add({
        id: genId(),
        nom,
        orientationParDefaut,
        sAppliqueA,
        champs: propre,
        archive: false,
        creeLe: now,
        modifieLe: now,
      });
    }
    onFermer();
  }

  async function supprimer() {
    if (!existant) return;
    if (
      !confirm(
        `Supprimer le type de relation « ${existant.nom} » ? Les relations déjà créées gardent leurs valeurs, mais ce type ne sera plus proposé.`,
      )
    )
      return;
    await db.typeRelationDefinitions.update(existant.id, { archive: true, modifieLe: maintenant() });
    onFermer();
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 12 }}>
      <input
        className="champ"
        autoFocus
        placeholder="Nom (ex : Route commerciale)"
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        style={{ marginBottom: 10 }}
      />

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Types concernés
      </div>
      <div className="grille-2" style={{ marginBottom: 10 }}>
        {TOUS_TYPES.map((t) => (
          <button
            key={t}
            className="bouton"
            style={sAppliqueA.includes(t) ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => toggleType(t)}
          >
            {labelDe(t)}
          </button>
        ))}
      </div>

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Orientation par défaut
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button
          className="bouton"
          style={orientationParDefaut === "bi" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          onClick={() => setOrientationParDefaut("bi")}
        >
          Bidirectionnelle
        </button>
        <button
          className="bouton"
          style={orientationParDefaut === "uni" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          onClick={() => setOrientationParDefaut("uni")}
        >
          Unidirectionnelle
        </button>
      </div>

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Champs
      </div>
      <div className="liste-simple" style={{ marginBottom: 8 }}>
        {champs.map((c, i) => (
          <div key={c.id} className="carte-ui">
            <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
              <input
                className="champ"
                placeholder="Nom du champ"
                value={c.nom}
                onChange={(e) => modifierChamp(i, { nom: e.target.value })}
                style={{ flex: 1 }}
              />
              <button className="bouton-icone" onClick={() => supprimerChamp(i)} aria-label="Retirer">
                <X size={14} strokeWidth={1.75} />
              </button>
            </div>
            <div className="grille-2" style={{ marginBottom: 6 }}>
              {TYPES_CHAMP.map((t) => (
                <button
                  key={t}
                  className="bouton"
                  style={c.typeChamp === t ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                  onClick={() => modifierChamp(i, { typeChamp: t })}
                >
                  {LABELS_TYPE_CHAMP[t]}
                </button>
              ))}
            </div>
            {c.typeChamp === "nombre" && (
              <input
                className="champ"
                placeholder="Unité (optionnelle)"
                value={c.unite ?? ""}
                onChange={(e) => modifierChamp(i, { unite: e.target.value })}
              />
            )}
            {c.typeChamp === "choix" && (
              <input
                className="champ"
                placeholder="Options séparées par des virgules"
                value={(c.options ?? []).join(", ")}
                onChange={(e) =>
                  modifierChamp(i, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })
                }
              />
            )}
          </div>
        ))}
      </div>
      <button className="bouton" style={{ marginBottom: 12 }} onClick={ajouterChamp}>
        + Champ
      </button>

      <div className="ligne-entre">
        {existant ? (
          <button className="bouton" style={{ color: "var(--rouge)" }} onClick={supprimer}>
            Supprimer
          </button>
        ) : (
          <button className="bouton" onClick={onFermer}>
            Annuler
          </button>
        )}
        <button className="bouton bouton-accent" disabled={!nom.trim() || sAppliqueA.length === 0} onClick={sauvegarder}>
          Enregistrer
        </button>
      </div>
    </div>
  );
}
