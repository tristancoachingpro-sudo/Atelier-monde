import { useState, useEffect } from "react";
import { MapPin } from "lucide-react";
import type { DateJeu } from "@/types/temps";
import { calendrierDeLieu, formaterDate } from "@/lib/calendrier";
import type { Calendrier } from "@/types/calendrier";
import SelecteurEntite from "@/components/entite/SelecteurEntite";

interface Props {
  lieuId?: string;
  date?: DateJeu;
  onValider: (lieuId: string, date: DateJeu) => void;
  onAnnuler: () => void;
}

export default function SelecteurLieuDate({ lieuId, date, onValider, onAnnuler }: Props) {
  const [lieuChoisi, setLieuChoisi] = useState<string | undefined>(lieuId);
  const [an, setAn] = useState(date?.an ?? 0);
  const [jour, setJour] = useState(date?.jour ?? 1);
  const [heure, setHeure] = useState<number | undefined>(date?.heure);
  const [cal, setCal] = useState<Calendrier | undefined>();

  useEffect(() => {
    if (!lieuChoisi) return;
    calendrierDeLieu(lieuChoisi).then(setCal);
  }, [lieuChoisi]);

  return (
    <div className="carte-ui" style={{ marginBottom: 12 }}>
      <div className="titre-h2" style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <MapPin size={13} strokeWidth={1.75} />
        Lieu et date
      </div>
      <div style={{ marginBottom: 12 }}>
        <SelecteurEntite
          valeur={lieuChoisi}
          onChoisir={setLieuChoisi}
          typesAutorises={["lieu"]}
          typeParDefautCreation="lieu"
          placeholder="Chercher un lieu…"
        />
      </div>

      <div className="grille-2" style={{ marginBottom: 8 }}>
        <label>
          <div className="texte-att">{cal?.nomEre ?? "An"}</div>
          <input className="champ" type="number" value={an} onChange={(e) => setAn(Number(e.target.value))} />
        </label>
        <label>
          <div className="texte-att">Jour</div>
          <input className="champ" type="number" min={1} value={jour} onChange={(e) => setJour(Number(e.target.value))} />
        </label>
      </div>
      <label>
        <div className="texte-att">Heure (optionnel)</div>
        <input
          className="champ"
          type="number"
          min={0}
          max={(cal?.heuresParJour ?? 24) - 1}
          value={heure ?? ""}
          onChange={(e) => setHeure(e.target.value === "" ? undefined : Number(e.target.value))}
        />
      </label>

      {lieuChoisi && (
        <div className="texte-att" style={{ margin: "8px 0" }}>
          Aperçu : {formaterDate(cal, { an, jour, heure })}
        </div>
      )}

      <div className="ligne-entre" style={{ marginTop: 12 }}>
        <button className="bouton" onClick={onAnnuler}>
          Annuler
        </button>
        <button
          className="bouton bouton-accent"
          disabled={!lieuChoisi}
          onClick={() => lieuChoisi && onValider(lieuChoisi, { an, jour, heure })}
        >
          Valider
        </button>
      </div>
    </div>
  );
}
