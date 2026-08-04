import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import { validerPaliers, type Palier, type StatDefinition } from "@/types/stats";
import { LABEL_TYPE, type TypeEntite } from "@/types/entites";
import { creerJeuDeStatsDepart } from "@/lib/statsDepart";

const TOUS_TYPES: TypeEntite[] = ["personnage", "lieu", "faction", "pouvoir", "objet", "espece", "axiome"];

export default function StatsParam() {
  const defs = useLiveQuery(() => db.statDefinitions.filter((d) => !d.archive).toArray(), []) ?? [];
  const [creation, setCreation] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function jeuDeDepart() {
    const n = await creerJeuDeStatsDepart();
    setMessage(n > 0 ? `${n} stats créées. Renomme les paliers comme tu veux.` : "Ces stats existent déjà.");
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Stats</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        Chaque stat porte sa propre échelle de paliers nommés. Tu choisis un palier, la valeur suit ;
        tu tapes une valeur, le palier suit.
      </p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <button className="bouton bouton-accent" onClick={() => setCreation(true)}>
          + Nouvelle stat
        </button>
        {defs.length === 0 && (
          <button className="bouton" onClick={jeuDeDepart}>
            Partir d'un jeu tout prêt
          </button>
        )}
      </div>

      {message && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          {message}
        </div>
      )}
      {creation && <EditeurStat onFermer={() => setCreation(false)} />}
      <div className="liste-simple">
        {defs.map((d) => (
          <EditeurStat key={d.id} existante={d} />
        ))}
      </div>
    </div>
  );
}

function EditeurStat({ existante, onFermer }: { existante?: StatDefinition; onFermer?: () => void }) {
  const [nom, setNom] = useState(existante?.nom ?? "");
  const [categorie, setCategorie] = useState(existante?.categorie ?? "");
  const [quantifiee, setQuantifiee] = useState(existante?.quantifiee ?? true);
  const [uniteBase, setUniteBase] = useState(existante?.uniteBase ?? "");
  const [sAppliqueA, setSAppliqueA] = useState<TypeEntite[]>(existante?.sAppliqueA ?? []);
  const [paliers, setPaliers] = useState<Palier[]>(existante?.paliers ?? []);
  const [erreur, setErreur] = useState<string | null>(null);
  const [ouvert, setOuvert] = useState(!existante);

  function toggleType(t: TypeEntite) {
    setSAppliqueA((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  function ajouterPalierBas() {
    const premier = [...paliers].sort((a, b) => a.ordre - b.ordre)[0];
    const nouveau: Palier = { id: genId(), ordre: -1, nom: "", min: premier ? premier.min - 1 : 0, max: premier ? premier.min : 1 };
    setPaliers([nouveau, ...paliers].map((p, i) => ({ ...p, ordre: i })));
  }

  function ajouterPalierHaut() {
    const tries = [...paliers].sort((a, b) => a.ordre - b.ordre);
    const dernier = tries[tries.length - 1];
    const nouveau: Palier = { id: genId(), ordre: tries.length, nom: "", min: dernier ? dernier.max : 0, max: dernier ? dernier.max + 1 : 1 };
    setPaliers([...tries, nouveau]);
  }

  function majPalier(id: string, patch: Partial<Palier>) {
    setPaliers((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  async function sauvegarder() {
    const err = validerPaliers(paliers);
    if (err) {
      setErreur(err);
      return;
    }
    setErreur(null);
    const now = maintenant();
    if (existante) {
      await db.statDefinitions.update(existante.id, { nom, categorie: categorie || undefined, quantifiee, uniteBase: uniteBase || undefined, sAppliqueA, paliers, modifieLe: now });
      setOuvert(false);
    } else {
      await db.statDefinitions.add({
        id: genId(),
        nom,
        categorie: categorie || undefined,
        sAppliqueA,
        quantifiee,
        uniteBase: uniteBase || undefined,
        paliers,
        archive: false,
        creeLe: now,
        modifieLe: now,
      });
      onFermer?.();
    }
  }

  async function archiver() {
    if (!existante) return;
    await db.statDefinitions.update(existante.id, { archive: true, modifieLe: maintenant() });
  }

  if (existante && !ouvert) {
    return (
      <div className="carte-ui ligne-entre" onClick={() => setOuvert(true)} style={{ cursor: "pointer" }}>
        <span>{existante.nom}</span>
        <span className="texte-att">{existante.categorie}</span>
      </div>
    );
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 12 }}>
      <input className="champ" placeholder="Nom de la stat" value={nom} onChange={(e) => setNom(e.target.value)} style={{ marginBottom: 8 }} />
      <input className="champ" placeholder="Catégorie (optionnel)" value={categorie} onChange={(e) => setCategorie(e.target.value)} style={{ marginBottom: 8 }} />

      <div className="texte-att" style={{ marginBottom: 4 }}>
        S'applique à
      </div>
      <div className="grille-2" style={{ marginBottom: 8 }}>
        {TOUS_TYPES.map((t) => (
          <button
            key={t}
            className="bouton"
            style={sAppliqueA.includes(t) ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => toggleType(t)}
          >
            {LABEL_TYPE[t]}
          </button>
        ))}
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <input type="checkbox" checked={quantifiee} onChange={(e) => setQuantifiee(e.target.checked)} />
        Quantifiée (valeur numérique)
      </label>

      {quantifiee && (
        <input className="champ" placeholder="Unité de base (ex: km/s)" value={uniteBase} onChange={(e) => setUniteBase(e.target.value)} style={{ marginBottom: 8 }} />
      )}

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Paliers (contigus, bornés)
      </div>
      <div className="liste-simple" style={{ marginBottom: 8 }}>
        {[...paliers].sort((a, b) => a.ordre - b.ordre).map((p) => (
          <div key={p.id} style={{ display: "flex", gap: 6 }}>
            <input className="champ" placeholder="Nom" value={p.nom} onChange={(e) => majPalier(p.id, { nom: e.target.value })} style={{ flex: 2 }} />
            <input className="champ" type="number" value={p.min} onChange={(e) => majPalier(p.id, { min: Number(e.target.value) })} style={{ flex: 1 }} />
            <input className="champ" type="number" value={p.max} onChange={(e) => majPalier(p.id, { max: Number(e.target.value) })} style={{ flex: 1 }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <button className="bouton" onClick={ajouterPalierBas}>
          + palier plus faible
        </button>
        <button className="bouton" onClick={ajouterPalierHaut}>
          + palier plus fort
        </button>
      </div>

      {erreur && <div style={{ color: "var(--rouge)", marginBottom: 8 }}>{erreur}</div>}

      <div className="ligne-entre">
        {existante ? (
          <button className="bouton" onClick={archiver}>
            Archiver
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
