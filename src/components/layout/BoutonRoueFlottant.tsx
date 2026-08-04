import { useRoue } from "@/state/RoueContext";

export default function BoutonRoueFlottant() {
  const { ouvrirRoue } = useRoue();
  return (
    <button className="bouton-roue-flottant" onClick={() => ouvrirRoue()} aria-label="Ouvrir la roue">
      ◎
    </button>
  );
}
