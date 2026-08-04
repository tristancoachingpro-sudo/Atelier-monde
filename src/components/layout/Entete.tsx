import { useCreationRapide } from "@/state/CreationRapideContext";

export default function Entete({ onOuvrirTiroir }: { onOuvrirTiroir: () => void }) {
  const { ouvrirCreation } = useCreationRapide();

  return (
    <div className="entete-app">
      <div className="gauche">
        <button className="bouton-icone" onClick={onOuvrirTiroir} aria-label="Ouvrir le menu">
          ☰
        </button>
      </div>
      <div className="droite">
        <button className="bouton-icone" onClick={() => ouvrirCreation()} aria-label="Créer">
          +
        </button>
      </div>
    </div>
  );
}
