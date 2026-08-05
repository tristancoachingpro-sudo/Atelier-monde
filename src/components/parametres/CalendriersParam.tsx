import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X, Plus } from "lucide-react";
import { db } from "@/db/db";
import { maintenant } from "@/lib/id";
import type { MoisDef, SaisonDef } from "@/types/calendrier";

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
  const [mois, setMois] = useState<MoisDef[]>(cal?.mois ?? []);
  const [saisons, setSaisons] = useState<SaisonDef[]>(cal?.saisons ?? []);
  const [nomsJours, setNomsJours] = useState<string[]>(cal?.nomsJours ?? []);

  if (!cal) return null;

  async function sauvegarder() {
    await db.calendriers.update(calendrierId, {
      nomEre,
      joursParAn,
      heuresParJour,
      mois: mois.length > 0 ? mois : undefined,
      saisons: saisons.length > 0 ? saisons : undefined,
      nomsJours: nomsJours.length > 0 ? nomsJours : undefined,
    });
  }

  return (
    <div className="carte-ui">
      <div className="titre-h2">{nomRacine}</div>

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Nom de l'ère et jours par an
      </div>
      <div className="grille-2" style={{ marginBottom: 8 }}>
        <input className="champ" placeholder="Nom de l'ère" value={nomEre} onChange={(e) => setNomEre(e.target.value)} />
        <input className="champ" type="number" value={joursParAn} onChange={(e) => setJoursParAn(Number(e.target.value))} />
      </div>

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Heures par jour
      </div>
      <input className="champ" type="number" value={heuresParJour} onChange={(e) => setHeuresParJour(Number(e.target.value))} style={{ marginBottom: 16 }} />

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Mois (optionnel — sinon "jour solaire n° X")
      </div>
      <div className="liste-simple" style={{ marginBottom: 8 }}>
        {mois.map((m, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <input
              className="champ"
              placeholder="Nom du mois"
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
            <button className="bouton-icone" onClick={() => setMois((prev) => prev.filter((_, ii) => ii !== i))} aria-label="Retirer">
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        ))}
        <button className="bouton" onClick={() => setMois((prev) => [...prev, { nom: "", longueur: 30 }])}>
          <Plus size={14} strokeWidth={1.75} />
          Mois
        </button>
      </div>

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Saisons (optionnel — indépendantes des mois)
      </div>
      <div className="liste-simple" style={{ marginBottom: 8 }}>
        {saisons.map((s, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <input
              className="champ"
              placeholder="Nom de la saison"
              style={{ flex: 2 }}
              value={s.nom}
              onChange={(e) => setSaisons((prev) => prev.map((ss, ii) => (ii === i ? { ...ss, nom: e.target.value } : ss)))}
            />
            <input
              className="champ"
              type="number"
              style={{ flex: 1 }}
              value={s.longueur}
              onChange={(e) => setSaisons((prev) => prev.map((ss, ii) => (ii === i ? { ...ss, longueur: Number(e.target.value) } : ss)))}
            />
            <button className="bouton-icone" onClick={() => setSaisons((prev) => prev.filter((_, ii) => ii !== i))} aria-label="Retirer">
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        ))}
        <button className="bouton" onClick={() => setSaisons((prev) => [...prev, { nom: "", longueur: 120 }])}>
          <Plus size={14} strokeWidth={1.75} />
          Saison
        </button>
      </div>

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Jours de la semaine (optionnel — cycle continu, sans lien avec l'année)
      </div>
      <div className="liste-simple" style={{ marginBottom: 16 }}>
        {nomsJours.map((j, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <input
              className="champ"
              placeholder="Nom du jour"
              value={j}
              onChange={(e) => setNomsJours((prev) => prev.map((jj, ii) => (ii === i ? e.target.value : jj)))}
            />
            <button className="bouton-icone" onClick={() => setNomsJours((prev) => prev.filter((_, ii) => ii !== i))} aria-label="Retirer">
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        ))}
        <button className="bouton" onClick={() => setNomsJours((prev) => [...prev, ""])}>
          <Plus size={14} strokeWidth={1.75} />
          Jour
        </button>
      </div>

      <button className="bouton bouton-accent" onClick={sauvegarder}>
        Enregistrer
      </button>
    </div>
  );
}
