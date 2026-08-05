import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ScrollText, Pencil } from "lucide-react";
import { db } from "@/db/db";

export default function LoreFixe() {
  const univers = useLiveQuery(() => db.univers.get("univers"), []);
  const [edition, setEdition] = useState(false);
  const [texte, setTexte] = useState("");

  if (!univers) return null;

  function ouvrirEdition() {
    setTexte(univers?.loreMonde ?? "");
    setEdition(true);
  }

  async function sauvegarder() {
    await db.univers.update("univers", { loreMonde: texte });
    setEdition(false);
  }

  return (
    <div className="eirval-hero">
      <div className="eirval-hero-titre">
        <ScrollText size={24} strokeWidth={1.6} />
        Eirval
      </div>

      {edition ? (
        <div>
          <textarea
            className="champ"
            rows={10}
            autoFocus
            value={texte}
            placeholder="La nature du monde, ses lois — magie, physique, règles —, ses cultures…"
            onChange={(e) => setTexte(e.target.value)}
            style={{ marginBottom: 10, fontFamily: "var(--police-corps)", lineHeight: 1.6 }}
          />
          <div className="ligne-entre">
            <button className="bouton" onClick={() => setEdition(false)}>
              Annuler
            </button>
            <button className="bouton bouton-accent" onClick={sauvegarder}>
              Enregistrer
            </button>
          </div>
        </div>
      ) : (
        <div onClick={ouvrirEdition} style={{ cursor: "pointer" }}>
          {univers.loreMonde ? (
            <div className="eirval-hero-texte">{univers.loreMonde}</div>
          ) : (
            <div className="texte-att" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Pencil size={14} />
              Décris la nature d'Eirval — ses lois, sa magie, ses cultures…
            </div>
          )}
        </div>
      )}
    </div>
  );
}
