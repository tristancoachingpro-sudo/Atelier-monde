import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import { LABEL_TYPE, type TypeEntite } from "@/types/entites";
import type { EtatDefinition, ModificateurEtat } from "@/types/etats";

const TOUS_TYPES: TypeEntite[] = ["personnage", "lieu", "faction", "religion", "culture", "pouvoir", "objet", "espece", "axiome"];

export default function EtatsParam() {
  const defs = useLiveQuery(() => db.etatDefinitions.filter((d) => !d.archive).toArray(), []) ?? [];
  const [creation, setCreation] = useState(false);

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">États</h1>
      <button className="bouton bouton-accent" style={{ marginBottom: 16 }} onClick={() => setCreation(true)}>
        + Nouvel état
      </button>
      {creation && <EditeurEtat onFermer={() => setCreation(false)} />}
      <div className="liste-simple">
        {defs.map((d) => (
          <EditeurEtat key={d.id} existant={d} />
        ))}
      </div>
    </div>
  );
}

function EditeurEtat({ existant, onFermer }: { existant?: EtatDefinition; onFermer?: () => void }) {
  const [nom, setNom] = useState(existant?.nom ?? "");
  const [symbole, setSymbole] = useState(existant?.symbole ?? "");
  const [sAppliqueA, setSAppliqueA] = useState<TypeEntite[]>(existant?.sAppliqueA ?? []);
  const [rendImpossible, setRendImpossible] = useState(existant?.rendImpossible ?? false);
  const [propagationEnfants, setPropagationEnfants] = useState(existant?.propagationEnfants ?? false);
  const [propagationHabitants, setPropagationHabitants] = useState(existant?.propagationHabitants ?? false);
  const [definitif, setDefinitif] = useState(existant?.definitif ?? false);
  const [dureeParDefaut, setDureeParDefaut] = useState(existant?.dureeParDefaut?.toString() ?? "");
  const [modificateurs, setModificateurs] = useState<ModificateurEtat[]>(existant?.modificateurs ?? []);
  const [ouvert, setOuvert] = useState(!existant);

  const statDefs = useLiveQuery(() => db.statDefinitions.filter((s) => !s.archive).toArray(), []) ?? [];

  function toggleType(t: TypeEntite) {
    setSAppliqueA((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  function ajouterModificateur() {
    if (statDefs.length === 0) return;
    setModificateurs((prev) => [...prev, { statId: statDefs[0].id, deltaPaliers: -1 }]);
  }

  async function sauvegarder() {
    const now = maintenant();
    const data = {
      nom,
      symbole: symbole || undefined,
      sAppliqueA,
      rendImpossible,
      propagationEnfants,
      propagationHabitants,
      definitif,
      annulePar: existant?.annulePar ?? [],
      exclusifAvec: existant?.exclusifAvec ?? [],
      dureeParDefaut: dureeParDefaut ? Number(dureeParDefaut) : undefined,
      modificateurs,
      modifieLe: now,
    };
    if (existant) {
      await db.etatDefinitions.update(existant.id, data);
      setOuvert(false);
    } else {
      await db.etatDefinitions.add({ id: genId(), archive: false, creeLe: now, ...data });
      onFermer?.();
    }
  }

  async function archiver() {
    if (!existant) return;
    await db.etatDefinitions.update(existant.id, { archive: true, modifieLe: maintenant() });
  }

  if (existant && !ouvert) {
    return (
      <div className="carte-ui ligne-entre" onClick={() => setOuvert(true)} style={{ cursor: "pointer" }}>
        <span>
          {existant.symbole} {existant.nom}
        </span>
        {existant.rendImpossible && <span className="pastille">bloquant</span>}
      </div>
    );
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <input className="champ" placeholder="Nom" value={nom} onChange={(e) => setNom(e.target.value)} style={{ flex: 3 }} />
        <input className="champ" placeholder="†" value={symbole} onChange={(e) => setSymbole(e.target.value)} style={{ flex: 1 }} />
      </div>

      <div className="texte-att" style={{ marginBottom: 4 }}>
        S'applique à
      </div>
      <div className="grille-2" style={{ marginBottom: 8 }}>
        {TOUS_TYPES.map((t) => (
          <button key={t} className="bouton" style={sAppliqueA.includes(t) ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => toggleType(t)}>
            {LABEL_TYPE[t]}
          </button>
        ))}
      </div>

      <div className="liste-simple" style={{ marginBottom: 8 }}>
        <label style={{ display: "flex", gap: 6 }}>
          <input type="checkbox" checked={rendImpossible} onChange={(e) => setRendImpossible(e.target.checked)} />
          Rend impossible (déclenche le blocage dur)
        </label>
        <label style={{ display: "flex", gap: 6 }}>
          <input type="checkbox" checked={propagationEnfants} onChange={(e) => setPropagationEnfants(e.target.checked)} />
          Propagation aux enfants (lieux descendants)
        </label>
        <label style={{ display: "flex", gap: 6 }}>
          <input type="checkbox" checked={propagationHabitants} onChange={(e) => setPropagationHabitants(e.target.checked)} />
          Propagation aux habitants du lieu
        </label>
        <label style={{ display: "flex", gap: 6 }}>
          <input type="checkbox" checked={definitif} onChange={(e) => setDefinitif(e.target.checked)} />
          Définitif (ne peut pas être levé)
        </label>
      </div>

      <input
        className="champ"
        type="number"
        placeholder="Durée par défaut (jours, optionnel)"
        value={dureeParDefaut}
        onChange={(e) => setDureeParDefaut(e.target.value)}
        style={{ marginBottom: 8 }}
      />

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Modificateurs
      </div>
      <div className="liste-simple" style={{ marginBottom: 8 }}>
        {modificateurs.map((m, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <select
              className="champ"
              style={{ flex: 2 }}
              value={m.statId}
              onChange={(e) => setModificateurs((prev) => prev.map((mm, ii) => (ii === i ? { ...mm, statId: e.target.value } : mm)))}
            >
              {statDefs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nom}
                </option>
              ))}
            </select>
            <input
              className="champ"
              type="number"
              style={{ flex: 1 }}
              value={m.deltaPaliers}
              onChange={(e) => setModificateurs((prev) => prev.map((mm, ii) => (ii === i ? { ...mm, deltaPaliers: Number(e.target.value) } : mm)))}
            />
          </div>
        ))}
        <button className="bouton" onClick={ajouterModificateur} disabled={statDefs.length === 0}>
          + Modificateur
        </button>
      </div>

      <div className="ligne-entre">
        {existant ? (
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
