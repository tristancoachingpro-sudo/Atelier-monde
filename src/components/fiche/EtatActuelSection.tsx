import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "@/db/db";
import type { Entite } from "@/types/entites";
import { etatsActifsSurEntite } from "@/lib/etats";
import { referenceMaintenant } from "@/lib/dateRef";
import { positionActuelle, type PositionActuelle } from "@/lib/position";
import { calendrierDeLieu, formaterDate } from "@/lib/calendrier";
import type { EtatActif } from "@/lib/etats";

export default function EtatActuelSection({ entite }: { entite: Entite }) {
  const navigate = useNavigate();
  const [etats, setEtats] = useState<EtatActif[]>([]);
  const [position, setPosition] = useState<PositionActuelle | undefined>();
  const [lieuNom, setLieuNom] = useState<string>("");
  const [dateTxt, setDateTxt] = useState<string>("");

  useEffect(() => {
    (async () => {
      const ref = await referenceMaintenant();
      if (ref) setEtats(await etatsActifsSurEntite(entite.id, ref));
      if (entite.type !== "lieu") {
        const pos = await positionActuelle(entite.id);
        setPosition(pos);
        if (pos) {
          const lieu = await db.entites.get(pos.lieuId);
          setLieuNom(lieu?.nom ?? "");
          const cal = await calendrierDeLieu(pos.lieuId);
          setDateTxt(formaterDate(cal, pos.date));
        }
      }
    })();
  }, [entite]);

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="titre-h2">État actuel</div>
      {etats.length === 0 && <div className="texte-att">Aucun état actif.</div>}
      <div className="liste-simple" style={{ marginBottom: position ? 12 : 0 }}>
        {etats.map((e) => (
          <div
            key={e.applique.id}
            className="pastille"
            style={{ cursor: "pointer" }}
            onClick={() => navigate(`/ecrire/${e.applique.sceneId}`)}
          >
            {e.def.symbole} {e.def.nom}
          </div>
        ))}
      </div>

      {entite.type !== "lieu" && (
        <>
          <div className="texte-att">Position actuelle</div>
          {position ? (
            <div className="pastille" style={{ cursor: "pointer" }} onClick={() => navigate(`/fiche/${position.lieuId}`)}>
              {lieuNom} — depuis {dateTxt}
            </div>
          ) : (
            <div className="texte-att">Inconnue (aucune scène écrite)</div>
          )}
        </>
      )}
    </div>
  );
}
