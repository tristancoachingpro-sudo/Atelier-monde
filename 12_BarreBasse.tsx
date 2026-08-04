import { NavLink } from "react-router-dom";

const ITEMS = [
  { to: "/", label: "Accueil", icone: "✦", exact: true },
  { to: "/ecrire", label: "Écrire", icone: "✎", prefixes: ["/ecrire", "/texte"] },
  { to: "/chronologie", label: "Chronologie", icone: "⏱" },
  { to: "/carte", label: "Carte", icone: "🗺" },
  { to: "/codex", label: "Codex", icone: "📖" },
];

export default function BarreBasse() {
  return (
    <nav className="barre-basse">
      {ITEMS.map((it) => {
        const actifSupplementaire = it.prefixes?.some((p) => location.hash.startsWith(`#${p}`)) ?? false;
        return (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.exact}
            className={({ isActive }) => (isActive || actifSupplementaire ? "actif" : "")}
          >
            <span className="icone">{it.icone}</span>
            <span>{it.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
