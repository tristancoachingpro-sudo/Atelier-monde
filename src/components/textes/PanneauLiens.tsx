import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { extraireLiens, resoudreLiens, cheminVers, type LienResolu } from "@/lib/liensResolus";

const ICONE: Record<string, string> = {
  entite: "◈",
  scene: "⌖",
  texte: "📖",
  introuvable: "？",
};

/** Liste les [[...]] du contenu et les rend cliquables, quel que soit ce qu'ils désignent. */
export default function PanneauLiens({ contenu }: { contenu: string }) {
  const navigate = useNavigate();
  const [liens, setLiens] = useState<LienResolu[]>([]);

  useEffect(() => {
    const noms = extraireLiens(contenu);
    if (noms.length === 0) {
      setLiens([]);
      return;
    }
    let annule = false;
    resoudreLiens(noms).then((r) => {
      if (!annule) setLiens(r);
    });
    return () => {
      annule = true;
    };
  }, [contenu]);

  if (liens.length === 0) return null;

  return (
    <div className="carte-ui" style={{ marginTop: 12 }}>
      <div className="texte-att" style={{ marginBottom: 6 }}>
        Renvois de ce chapitre
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {liens.map((l) => {
          const chemin = cheminVers(l);
          return (
            <span
              key={l.nom}
              className="pastille"
              style={{
                cursor: chemin ? "pointer" : "default",
                opacity: l.cible === "introuvable" ? 0.6 : 1,
              }}
              onClick={() => chemin && navigate(chemin)}
            >
              {ICONE[l.cible]} {l.nom}
              {l.detail && <span className="texte-att"> · {l.detail}</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
