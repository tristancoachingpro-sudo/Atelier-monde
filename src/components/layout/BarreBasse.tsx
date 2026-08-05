import { NavLink } from "react-router-dom";
import { Globe, Feather, Hourglass, Compass, BookOpen } from "lucide-react";

const ITEMS = [
  { to: "/", label: "Eirval", icone: Globe, exact: true },
  { to: "/ecrire", label: "Écrire", icone: Feather, exact: false },
  { to: "/chronologie", label: "Chronologie", icone: Hourglass, exact: false },
  { to: "/carte", label: "Carte", icone: Compass, exact: false },
  { to: "/codex", label: "Codex", icone: BookOpen, exact: false },
];

export default function BarreBasse() {
  return (
    <nav className="barre-basse">
      {ITEMS.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.exact}
          className={({ isActive }) => (isActive || (it.to === "/ecrire" && location.hash.startsWith("#/ecrire")) ? "actif" : "")}
        >
          <it.icone />
          <span>{it.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
