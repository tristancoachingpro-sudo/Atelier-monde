import { useNavigate } from "react-router-dom";
import { useCreationRapide } from "@/state/CreationRapideContext";

export default function Entete({ onOuvrirTiroir }: { onOuvrirTiroir: () => void }) {
  const { ouvrirCreation } = useCreationRapide();
  const navigate = useNavigate();

  return (
    <div className="entete-app">
      <div className="gauche">
        <button className="bouton-icone" onClick={onOuvrirTiroir} aria-label="Ouvrir le menu">
          ☰
        </button>
      </div>
      <div className="droite">
        <button className="bouton-icone" onClick={() => navigate("/parametres")} aria-label="Paramètres">
          ⚙
        </button>
        <button className="bouton-icone" onClick={() => ouvrirCreation()} aria-label="Créer">
          +
        </button>
      </div>
    </div>
  );
}
