import { Routes, Route, Link } from "react-router-dom";
import TypesParam from "./TypesParam";
import SectionsParam from "./SectionsParam";
import TypesRelationParam from "./TypesRelationParam";
import StatsParam from "./StatsParam";
import EtatsParam from "./EtatsParam";
import CalendriersParam from "./CalendriersParam";
import AmbiancesParam from "./AmbiancesParam";
import ModelesRoueParam from "./ModelesRoueParam";
import DiversParam from "./DiversParam";

function Menu() {
  const items = [
    { to: "types", label: "Types d'entités", desc: "Personnage, Lieu, Religion, Créature… les tiens" },
    { to: "sections", label: "Sections de fiche", desc: "Ce qu'affiche une fiche, par type d'entité" },
    { to: "types-relation", label: "Types de relation", desc: "Champs typés sur une relation (route commerciale…)" },
    { to: "stats", label: "Stats", desc: "Force, Vitesse, Intelligence… et leurs paliers" },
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
            <div>{it.label}</div>
            {it.desc && <div className="texte-att">{it.desc}</div>}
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
      <Route path="types" element={<TypesParam />} />
      <Route path="sections" element={<SectionsParam />} />
      <Route path="types-relation" element={<TypesRelationParam />} />
      <Route path="stats" element={<StatsParam />} />
      <Route path="etats" element={<EtatsParam />} />
      <Route path="calendriers" element={<CalendriersParam />} />
      <Route path="ambiances" element={<AmbiancesParam />} />
      <Route path="roues" element={<ModelesRoueParam />} />
      <Route path="divers" element={<DiversParam />} />
    </Routes>
  );
}
