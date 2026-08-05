import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { maintenant } from "@/lib/id";
import { slugifier, type TypeDefinition } from "@/types/typesEntite";

export default function TypesParam() {
  const types = useLiveQuery(() => db.typeDefinitions.filter((t) => !t.archive).toArray(), []) ?? [];
  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const [creation, setCreation] = useState(false);

  const tries = [...types].sort((a, b) => a.ordre - b.ordre);
  const compte = (id: string) => entites.filter((e) => e.type === id).length;

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Types d'entités</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        Crée les types dont ton univers a besoin : Religion, Créature, Vaisseau, Langue… Chaque type
        reste spécialisé, puisque les <Link to="/parametres/sections">sections</Link>, les{" "}
        <Link to="/parametres/stats">stats</Link> et les <Link to="/parametres/etats">états</Link> se
        déclarent par type.
      </p>

      <button className="bouton bouton-accent" style={{ marginBottom: 16 }} onClick={() => setCreation(true)}>
        + Nouveau type
      </button>

      {creation && <EditeurType ordreSuivant={tries.length} onFermer={() => setCreation(false)} />}

      <div className="liste-simple">
        {tries.map((t) => (
          <LigneType key={t.id} type={t} nbEntites={compte(t.id)} />
        ))}
      </div>
    </div>
  );
}

function LigneType({ type, nbEntites }: { type: TypeDefinition; nbEntites: number }) {
  const [edition, setEdition] = useState(false);
  if (edition) return <EditeurType existant={type} nbEntites={nbEntites} onFermer={() => setEdition(false)} />;

  return (
    <div className="carte-ui ligne-entre" style={{ cursor: "pointer" }} onClick={() => setEdition(true)}>
      <span>
        {type.symbole} {type.nom}
        {type.systeme && <span className="texte-att"> · système</span>}
      </span>
      <span className="texte-att">{nbEntites > 0 ? `${nbEntites} entité(s)` : "vide"}</span>
    </div>
  );
}

function EditeurType({
  existant,
  nbEntites,
  ordreSuivant,
  onFermer,
}: {
  existant?: TypeDefinition;
  nbEntites?: number;
  ordreSuivant?: number;
  onFermer: () => void;
}) {
  const [nom, setNom] = useState(existant?.nom ?? "");
  const [symbole, setSymbole] = useState(existant?.symbole ?? "");
  const [erreur, setErreur] = useState<string | null>(null);

  async function sauvegarder() {
    const propre = nom.trim();
    if (!propre) return;
    const now = maintenant();

    if (existant) {
      await db.typeDefinitions.update(existant.id, { nom: propre, symbole: symbole || undefined, modifieLe: now });
      onFermer();
      return;
    }

    const id = slugifier(propre);
    const dejaLa = await db.typeDefinitions.get(id);
    if (dejaLa) {
      setErreur(`Un type « ${dejaLa.nom} » existe déjà.`);
      return;
    }
    await db.typeDefinitions.add({
      id,
      nom: propre,
      symbole: symbole || undefined,
      systeme: false,
      ordre: ordreSuivant ?? 0,
      archive: false,
      creeLe: now,
      modifieLe: now,
    });
    onFermer();
  }

  async function supprimer() {
    if (!existant) return;
    if (existant.systeme) return;
    if ((nbEntites ?? 0) > 0) {
      setErreur(
        `Ce type porte encore ${nbEntites} entité(s). Change leur type (appui long sur une entité) avant de le supprimer.`,
      );
      return;
    }
    await db.typeDefinitions.update(existant.id, { archive: true, modifieLe: maintenant() });
    onFermer();
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <input
          className="champ"
          placeholder="Nom du type (ex : Religion)"
          value={nom}
          autoFocus
          onChange={(e) => setNom(e.target.value)}
          style={{ flex: 3 }}
        />
        <input
          className="champ"
          placeholder="✦"
          value={symbole}
          onChange={(e) => setSymbole(e.target.value)}
          style={{ flex: 1 }}
        />
      </div>

      {existant?.systeme && (
        <div className="texte-att" style={{ marginBottom: 10 }}>
          Type système : il porte l'arbre spatial, les calendriers et la carte. Il peut être renommé
          mais pas supprimé.
        </div>
      )}

      {erreur && <div style={{ color: "var(--rouge)", marginBottom: 10 }}>{erreur}</div>}

      <div className="ligne-entre">
        {existant && !existant.systeme ? (
          <button className="bouton" style={{ color: "var(--rouge)" }} onClick={supprimer}>
            Supprimer
          </button>
        ) : (
          <button className="bouton" onClick={onFermer}>
            {existant ? "Fermer" : "Annuler"}
          </button>
        )}
        <button className="bouton bouton-accent" disabled={!nom.trim()} onClick={sauvegarder}>
          Enregistrer
        </button>
      </div>
    </div>
  );
}
