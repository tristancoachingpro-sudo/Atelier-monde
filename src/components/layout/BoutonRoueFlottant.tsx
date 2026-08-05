import { Gauge } from "lucide-react";
import { useRoue } from "@/state/RoueContext";

export default function BoutonRoueFlottant() {
  const { ouvrirRoue } = useRoue();
  return (
    <button className="bouton-roue-flottant" onClick={() => ouvrirRoue()} aria-label="Ouvrir la roue">
      <Gauge size={26} strokeWidth={1.75} />
    </button>
  );
}
