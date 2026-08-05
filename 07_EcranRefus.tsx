import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Refus } from "@/types/refus";

interface Props {
  refus: Refus;
  onFermer: () => void;
  /** si fourni, l'utilisateur peut forcer malgré l'incohérence : réservé aux cas exceptionnels
   * (fantôme, rêve, clone, résurrection, narrateur non fiable…). */
  onForcer?: () => void;
}

export default function EcranRefus({ refus, onFermer, onForcer }: Props) {
  const navigate = useNavigate();
  const [confirmeExceptionnel, setConfirmeExceptionnel] = useState(false);

  return (
    <div className="overlay-plein">
      <div className="conteneur">
        <div className="carte-ui" style={{ borderColor: "var(--rouge)" }}>
          <div className="titre-h1" style={{ color: "var(--rouge)" }}>
            Cas exceptionnel
          </div>
          <p>{refus.message}</p>
          <p className="texte-att" style={{ marginBottom: 16 }}>
            Normalement impossible dans la cohérence du monde. Si c'est voulu — fantôme, rêve,
            clone, résurrection, narrateur peu fiable… — tu peux forcer ci-dessous.
          </p>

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
                    → {l.label}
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

          {onForcer && (
            <div style={{ borderTop: "1px solid var(--bordure)", paddingTop: 12, marginBottom: 12 }}>
              <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: "0.9rem", marginBottom: 10 }}>
                <input
                  type="checkbox"
                  checked={confirmeExceptionnel}
                  onChange={(e) => setConfirmeExceptionnel(e.target.checked)}
                  style={{ marginTop: 3 }}
                />
                <span>Je sais que c'est un cas exceptionnel et j'assume l'incohérence.</span>
              </label>
              <button
                className="bouton"
                style={{
                  width: "100%",
                  borderColor: "var(--rouge)",
                  color: "var(--rouge)",
                  opacity: confirmeExceptionnel ? 1 : 0.5,
                }}
                disabled={!confirmeExceptionnel}
                onClick={onForcer}
              >
                Forcer quand même
              </button>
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
