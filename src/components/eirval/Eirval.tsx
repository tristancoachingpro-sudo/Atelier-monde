import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { User, MapPin, Landmark, Shield, Church, Palette, Wand2, PawPrint, Gem, ScrollText } from "lucide-react";
import { db } from "@/db/db";
import LoreFixe from "./LoreFixe";
import JournalMonde from "./JournalMonde";

const TUILES: { label: string; icon: typeof User; to: string }[] = [
  { label: "Personnages", icon: User, to: "/codex?type=personnage" },
  { label: "Lieux", icon: MapPin, to: "/codex?type=lieu" },
  { label: "Villes", icon: Landmark, to: "/codex?type=lieu&niveau=ville" },
  { label: "Factions", icon: Shield, to: "/codex?type=faction" },
  { label: "Religions", icon: Church, to: "/codex?type=religion" },
  { label: "Cultures", icon: Palette, to: "/codex?type=culture" },
  { label: "Pouvoirs", icon: Wand2, to: "/codex?type=pouvoir" },
  { label: "Espèces", icon: PawPrint, to: "/codex?type=espece" },
  { label: "Objets", icon: Gem, to: "/codex?type=objet" },
  { label: "Axiomes", icon: ScrollText, to: "/codex?type=axiome" },
];

export default function Eirval() {
  const navigate = useNavigate();
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];

  const mots = scenes.reduce(
    (total, s) => total + s.segments.reduce((t, seg) => t + (seg.texte.trim() ? seg.texte.trim().split(/\s+/).length : 0), 0),
    0,
  );

  return (
    <div className="ecran conteneur">
      <LoreFixe />

      <JournalMonde />

      <div className="trait-orne" />

      <div className="titre-h2">Codex</div>
      <div className="grille-tuiles" style={{ marginBottom: 24 }}>
        {TUILES.map((t) => (
          <div key={t.to} className="tuile-codex" onClick={() => navigate(t.to)}>
            <t.icon size={22} strokeWidth={1.6} />
            {t.label}
          </div>
        ))}
      </div>

      <div className="titre-h2">L'état d'Eirval</div>
      <div className="grille-stats">
        <div className="stat-tuile">
          <span className="valeur">{mots}</span>
          <span className="label">Mots écrits</span>
        </div>
        <div className="stat-tuile">
          <span className="valeur">{entites.length}</span>
          <span className="label">Entités</span>
        </div>
        <div className="stat-tuile">
          <span className="valeur">{scenes.length}</span>
          <span className="label">Scènes</span>
        </div>
      </div>
    </div>
  );
}
