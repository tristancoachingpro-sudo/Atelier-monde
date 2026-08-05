import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ChampRevise } from "@/types/champs";
import { texteAuDate } from "@/types/champs";
import type { DateJeu } from "@/types/temps";

interface Props {
  label: string;
  champ: ChampRevise | undefined;
  dateAffichage?: DateJeu;
  onAjouterRevision: (texte: string, depuisDate?: DateJeu) => void;
  repliable?: boolean;
}

export default function ChampReviseur({ label, champ, dateAffichage, onAjouterRevision, repliable }: Props) {
  const [ouvert, setOuvert] = useState(!repliable);
  const [edition, setEdition] = useState(false);
  const [texte, setTexte] = useState("");
  const [dater, setDater] = useState(false);
  const [an, setAn] = useState(0);
  const [jour, setJour] = useState(1);

  const valeurActuelle = texteAuDate(champ, dateAffichage);

  function valider() {
    onAjouterRevision(texte, dater ? { an, jour } : undefined);
    setTexte("");
    setEdition(false);
    setDater(false);
  }

  return (
    <div style={{ marginBottom: 14 }}>
      <div className="ligne-entre" onClick={() => repliable && setOuvert((o) => !o)} style={{ cursor: repliable ? "pointer" : "default" }}>
        <div className="texte-att">{label}</div>
        {repliable && <span className="texte-att">{ouvert ? <ChevronDown size={14} strokeWidth={1.75} /> : <ChevronRight size={14} strokeWidth={1.75} />}</span>}
      </div>
      {ouvert && (
        <>
          {!edition ? (
            <div onClick={() => { setEdition(true); setTexte(valeurActuelle); }} style={{ minHeight: 24, whiteSpace: "pre-wrap", cursor: "text" }}>
              {valeurActuelle || <span className="texte-att">— vide, tap pour écrire —</span>}
            </div>
          ) : (
            <div>
              <textarea
                className="champ"
                rows={3}
                autoFocus
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
              />
              <div className="ligne-entre" style={{ marginTop: 6 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input type="checkbox" checked={dater} onChange={(e) => setDater(e.target.checked)} />
                  <span className="texte-att">à partir de quelle date ?</span>
                </label>
              </div>
              {dater && (
                <div className="grille-2" style={{ marginTop: 6 }}>
                  <input className="champ" type="number" placeholder="An" value={an} onChange={(e) => setAn(Number(e.target.value))} />
                  <input className="champ" type="number" placeholder="Jour" value={jour} onChange={(e) => setJour(Number(e.target.value))} />
                </div>
              )}
              <div className="ligne-entre" style={{ marginTop: 8 }}>
                <button className="bouton" onClick={() => setEdition(false)}>
                  Annuler
                </button>
                <button className="bouton bouton-accent" onClick={valider}>
                  Enregistrer
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
