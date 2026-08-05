import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { maintenant } from "@/lib/id";

export default function CalendriersParam() {
  const calendriers = useLiveQuery(() => db.calendriers.toArray(), []) ?? [];
  const racines = useLiveQuery(() => db.entites.filter((e) => e.type === "lieu" && !e.parentId && !e.archive).toArray(), []) ?? [];

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Calendriers</h1>
      <div className="liste-simple">
        {calendriers.length === 0 && <div className="texte-att">Aucun calendrier. Ouvre la fiche d'un lieu à la racine pour en créer un.</div>}
        {calendriers.map((c) => {
          const racine = racines.find((p) => p.id === c.planeteId);
          return <LigneCalendrier key={c.id} calendrierId={c.id} nomRacine={racine?.nom ?? "?"} />;
        })}
      </div>
    </div>
  );
}

function LigneCalendrier({ calendrierId, nomRacine }: { calendrierId: string; nomRacine: string }) {
  const cal = useLiveQuery(() => db.calendriers.get(calendrierId), [calendrierId]);
  const [nomEre, setNomEre] = useState(cal?.nomEre ?? "An");
  const [joursParAn, setJoursParAn] = useState(cal?.joursParAn ?? 480);
  const [heuresParJour, setHeuresParJour] = useState(cal?.heuresParJour ?? 24);
  const [mois, setMois] = useState(cal?.mois ?? []);

  if (!cal) return null;

  async function sauvegarder() {
    await db.calendriers.update(calendrierId, { nomEre, joursParAn, heuresParJour, mois: mois.length > 0 ? mois : undefined });
  }

  return (
    <div className="carte-ui">
      <div className="titre-h2">{nomRacine}</div>
      <div className="grille-2" style={{ marginBottom: 8 }}>
        <input className="champ" placeholder="Nom de l'ère" value={nomEre} onChange={(e) => setNomEre(e.target.value)} />
        <input className="champ" type="number" value={joursParAn} onChange={(e) => setJoursParAn(Number(e.target.value))} />
      </div>
      <input className="champ" type="number" value={heuresParJour} onChange={(e) => setHeuresParJour(Number(e.target.value))} style={{ marginBottom: 8 }} />

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Mois (optionnel — sinon "jour solaire n° X")
      </div>
      <div className="liste-simple" style={{ marginBottom: 8 }}>
        {mois.map((m, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <input
              className="champ"
              style={{ flex: 2 }}
              value={m.nom}
              onChange={(e) => setMois((prev) => prev.map((mm, ii) => (ii === i ? { ...mm, nom: e.target.value } : mm)))}
            />
            <input
              className="champ"
              type="number"
              style={{ flex: 1 }}
              value={m.longueur}
              onChange={(e) => setMois((prev) => prev.map((mm, ii) => (ii === i ? { ...mm, longueur: Number(e.target.value) } : mm)))}
            />
            <button className="bouton-icone" onClick={() => setMois((prev) => prev.filter((_, ii) => ii !== i))}>
              ×
            </button>
          </div>
        ))}
        <button className="bouton" onClick={() => setMois((prev) => [...prev, { nom: "", longueur: 30 }])}>
          + Mois
        </button>
      </div>

      <button className="bouton bouton-accent" onClick={sauvegarder}>
        Enregistrer
      </button>
    </div>
  );
}
