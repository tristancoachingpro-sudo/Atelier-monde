import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { MapPin } from "lucide-react";
import { db } from "@/db/db";
import type { DateJeu } from "@/types/temps";
import { calendrierDeLieu, formaterDate } from "@/lib/calendrier";
import { useEffect } from "react";
import type { Calendrier } from "@/types/calendrier";
import { ID_MONDE } from "@/lib/monde";

interface Props {
  lieuId?: string;
  date?: DateJeu;
  onValider: (lieuId: string, date: DateJeu) => void;
  onAnnuler: () => void;
}

export default function SelecteurLieuDate({ lieuId, date, onValider, onAnnuler }: Props) {
  const [recherche, setRecherche] = useState("");
  const [lieuChoisi, setLieuChoisi] = useState<string | undefined>(lieuId);
  const [an, setAn] = useState(date?.an ?? 0);
  const [jour, setJour] = useState(date?.jour ?? 1);
  const [heure, setHeure] = useState<number | undefined>(date?.heure);
  const [cal, setCal] = useState<Calendrier | undefined>();

  const lieux = useLiveQuery(() => db.entites.filter((e) => e.type === "lieu" && e.id !== ID_MONDE && !e.archive).toArray(), []) ?? [];
  const filtres = recherche
    ? lieux.filter((l) => l.nom.toLowerCase().includes(recherche.toLowerCase()))
    : lieux;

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
      <input
        className="champ"
        placeholder="Chercher un lieu…"
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
        style={{ marginBottom: 8 }}
      />
      <div className="liste-simple scroll-x" style={{ maxHeight: 140, overflowY: "auto", marginBottom: 12 }}>
        {filtres.map((l) => (
          <div
            key={l.id}
            className="arbre-noeud"
            style={l.id === lieuChoisi ? { background: "var(--fond-survol)" } : undefined}
            onClick={() => setLieuChoisi(l.id)}
          >
            {l.nom}
          </div>
        ))}
        {filtres.length === 0 && <div className="texte-att">Aucun lieu. Il sera créé en ligne ailleurs.</div>}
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
