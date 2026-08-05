import { useState, useEffect } from "react";
import { MapPin } from "lucide-react";
import type { DateJeu } from "@/types/temps";
import { calendrierDeLieu } from "@/lib/calendrier";
import type { Calendrier } from "@/types/calendrier";
import SelecteurEntite from "@/components/entite/SelecteurEntite";
import SelecteurDateJeu from "@/components/temps/SelecteurDateJeu";

interface Props {
  lieuId?: string;
  date?: DateJeu;
  onValider: (lieuId: string, date: DateJeu) => void;
  onAnnuler: () => void;
}

export default function SelecteurLieuDate({ lieuId, date, onValider, onAnnuler }: Props) {
  const [lieuChoisi, setLieuChoisi] = useState<string | undefined>(lieuId);
  const [dateChoisie, setDateChoisie] = useState<DateJeu>(date ?? { an: 0, jour: 1 });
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

      <SelecteurDateJeu valeur={dateChoisie} onChange={(v) => setDateChoisie(v ?? { an: 0, jour: 1 })} calendrier={cal} effacable={false} />

      <div className="ligne-entre" style={{ marginTop: 12 }}>
        <button className="bouton" onClick={onAnnuler}>
          Annuler
        </button>
        <button
          className="bouton bouton-accent"
          disabled={!lieuChoisi}
          onClick={() => lieuChoisi && onValider(lieuChoisi, dateChoisie)}
        >
          Valider
        </button>
      </div>
    </div>
  );
}
