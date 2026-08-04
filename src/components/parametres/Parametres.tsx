import { Routes, Route, Link } from "react-router-dom";
import StatsParam from "./StatsParam";
import EtatsParam from "./EtatsParam";
import CalendriersParam from "./CalendriersParam";
import AmbiancesParam from "./AmbiancesParam";
import ModelesRoueParam from "./ModelesRoueParam";
import DiversParam from "./DiversParam";

function Menu() {
  const items = [
    { to: "stats", label: "Stats" },
    { to: "etats", label: "États" },
    { to: "calendriers", label: "Calendriers" },
    { to: "ambiances", label: "Ambiances" },
    { to: "roues", label: "Modèles de roues" },
    { to: "divers", label: "Physique · Thème · Export/Import" },
  ];
  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Paramètres</h1>
      <div className="liste-simple">
        {items.map((it) => (
          <Link key={it.to} to={it.to} className="carte-ui" style={{ textDecoration: "none", color: "var(--texte)" }}>
            {it.label}
          </Link>
        ))}
        <Link to="/archives" className="carte-ui" style={{ textDecoration: "none", color: "var(--texte)" }}>
          Archives
        </Link>
      </div>
    </div>
  );
}

export default function Parametres() {
  return (
    <Routes>
      <Route index element={<Menu />} />
      <Route path="stats" element={<StatsParam />} />
      <Route path="etats" element={<EtatsParam />} />
      <Route path="calendriers" element={<CalendriersParam />} />
      <Route path="ambiances" element={<AmbiancesParam />} />
      <Route path="roues" element={<ModelesRoueParam />} />
      <Route path="divers" element={<DiversParam />} />
    </Routes>
  );
}
