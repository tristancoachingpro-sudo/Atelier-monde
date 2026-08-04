import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { db } from "@/db/db";
import type { Entite, NiveauLieu } from "@/types/entites";
import { NIVEAUX_LIEU } from "@/types/entites";
import { sousArbre, enfantsDirects } from "@/lib/entites";
import { habitantsActuels } from "@/lib/position";
import { genId, maintenant } from "@/lib/id";
import { calendrierParDefaut } from "@/types/calendrier";

export default function SectionLieu({ entite }: { entite: Entite }) {
  const navigate = useNavigate();
  const [enfants, setEnfants] = useState<Entite[]>([]);
  const [habitants, setHabitants] = useState<Entite[]>([]);
  const calendrier = useLiveQuery(() => db.calendriers.where("planeteId").equals(entite.id).first(), [entite.id]);

  useEffect(() => {
    enfantsDirects(entite.id).then(setEnfants);
    habitantsActuels(entite.id).then(async (ids) => {
      const es = await db.entites.bulkGet(ids);
      setHabitants(es.filter((e): e is Entite => !!e));
    });
  }, [entite.id]);

  async function creerCalendrier() {
    await db.calendriers.add({ id: genId(), ...calendrierParDefaut(entite.id), creeLe: maintenant() });
  }

  async function changerNiveau(niveau: NiveauLieu) {
    await db.entites.update(entite.id, { niveau, modifieLe: maintenant() });
  }

  return (
    <>
      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Niveau</div>
        <select aria-label="Niveau" className="champ" value={entite.niveau ?? "lieu"} onChange={(e) => changerNiveau(e.target.value as NiveauLieu)}>
          {NIVEAUX_LIEU.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      {entite.niveau === "planete" && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div className="titre-h2">Calendrier</div>
          {calendrier ? (
            <div className="texte-att">
              {calendrier.nomEre ?? "An"} · {calendrier.joursParAn} jours/an · {calendrier.heuresParJour} h/jour
            </div>
          ) : (
            <button className="bouton" onClick={creerCalendrier}>
              Créer un calendrier
            </button>
          )}
        </div>
      )}

      {enfants.length > 0 && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div className="titre-h2">Sous-arbre</div>
          <div className="liste-simple">
            {enfants.map((e) => (
              <div key={e.id} className="pastille" style={{ cursor: "pointer" }} onClick={() => navigate(`/fiche/${e.id}`)}>
                {e.nom}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Habitants actuels</div>
        {habitants.length === 0 && <div className="texte-att">Personne, pour l'instant.</div>}
        <div className="liste-simple">
          {habitants.map((h) => (
            <div key={h.id} className="pastille" style={{ cursor: "pointer" }} onClick={() => navigate(`/fiche/${h.id}`)}>
              {h.nom}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
