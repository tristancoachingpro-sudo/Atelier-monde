import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCreationRapide } from "@/state/CreationRapideContext";
import { creerEntite } from "@/lib/entites";
import type { TypeEntite, NiveauLieu } from "@/types/entites";
import { NIVEAUX_LIEU } from "@/types/entites";
import { useTypesEntite } from "@/hooks/useTypesEntite";


export default function PanneauCreationRapide() {
  const { labelDe, ids: TYPES } = useTypesEntite();
  const { ouverte, typeSuggere, fermerCreation } = useCreationRapide();
  const [type, setType] = useState<TypeEntite>(typeSuggere ?? "personnage");
  const [niveau, setNiveau] = useState<NiveauLieu>("lieu");
  const [nom, setNom] = useState("");
  const navigate = useNavigate();

  if (!ouverte) return null;

  async function creer() {
    if (!nom.trim()) return;
    const entite = await creerEntite({ type, nom, niveau: type === "lieu" ? niveau : undefined });
    setNom("");
    fermerCreation();
    navigate(`/fiche/${entite.id}`);
  }

  return (
    <>
      <div className="tiroir-fond" onClick={fermerCreation} />
      <div className="panneau-lateral">
        <div className="titre-h2">Nouvelle entité</div>
        <div className="grille-2" style={{ marginBottom: 16 }}>
          {TYPES.map((t) => (
            <button
              key={t}
              className="bouton"
              style={t === type ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
              onClick={() => setType(t)}
            >
              {labelDe(t)}
            </button>
          ))}
        </div>

        {type === "lieu" && (
          <>
            <div className="texte-att" style={{ marginBottom: 4 }}>
              Niveau
            </div>
            <div className="grille-2" style={{ marginBottom: 16 }}>
              {NIVEAUX_LIEU.map((n) => (
                <button
                  key={n}
                  className="bouton"
                  style={n === niveau ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                  onClick={() => setNiveau(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </>
        )}

        <input
          className="champ"
          placeholder="Nom"
          value={nom}
          autoFocus
          onChange={(e) => setNom(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && creer()}
        />
        <div className="ligne-entre" style={{ marginTop: 16 }}>
          <button className="bouton" onClick={fermerCreation}>
            Annuler
          </button>
          <button className="bouton bouton-accent" onClick={creer} disabled={!nom.trim()}>
            Créer
          </button>
        </div>
      </div>
    </>
  );
}
