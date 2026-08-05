import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Refus } from "@/types/refus";

export default function EcranRefus({ refus, onFermer }: { refus: Refus; onFermer: () => void }) {
  const navigate = useNavigate();

  return (
    <div className="overlay-plein">
      <div className="conteneur">
        <div className="carte-ui" style={{ borderColor: "var(--rouge)" }}>
          <div className="titre-h1" style={{ color: "var(--rouge)" }}>
            Impossible
          </div>
          <p>{refus.message}</p>

          {refus.liens.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div className="texte-att" style={{ marginBottom: 6 }}>
                Cause
              </div>
              {refus.liens.map((l, i) => (
                <div key={i}>
                  <button
                    className="bouton"
                    onClick={() => {
                      onFermer();
                      navigate(`/ecrire/${l.sceneId}`);
                    }}
                  >
                    <ArrowRight size={14} strokeWidth={1.75} style={{ marginRight: 4, verticalAlign: "-2px" }} />
                    {l.label}
                  </button>
                </div>
              ))}
            </div>
          )}

          {refus.scenesConcernees && refus.scenesConcernees.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div className="texte-att" style={{ marginBottom: 6 }}>
                Scènes qui deviendraient impossibles ({refus.scenesConcernees.length})
              </div>
              <div className="liste-simple">
                {refus.scenesConcernees.map((l, i) => (
                  <button
                    key={i}
                    className="bouton"
                    onClick={() => {
                      onFermer();
                      navigate(`/ecrire/${l.sceneId}`);
                    }}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button className="bouton bouton-accent" onClick={onFermer}>
            OK, modifier
          </button>
        </div>
      </div>
    </div>
  );
}
