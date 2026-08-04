import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/", label: "Accueil", icone: "🏠", exact: true },
  { to: "/ecrire/nouvelle", label: "Écrire", icone: "✎" },
  { to: "/bibliotheque", label: "Textes", icone: "📚" },
  { to: "/chronologie", label: "Chronologie", icone: "⏱" },
  { to: "/carte", label: "Carte", icone: "🗺" },
  { to: "/codex", label: "Codex", icone: "📖" },
];

export default function BarreBasse() {
  return (
    <nav className="barre-basse">
      {ITEMS.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.exact}
          className={({ isActive }) => (isActive || (it.to.startsWith("/ecrire") && location.hash.startsWith("#/ecrire")) ? "actif" : "")}
        >
          <span className="icone">{it.icone}</span>
          <span>{it.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
