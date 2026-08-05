import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Landmark, CalendarClock, ChevronRight } from "lucide-react";
import { db } from "@/db/db";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { motsDuTexte } from "@/types/textes";
import { IconeType } from "@/lib/iconesTypes";
import { ID_MONDE } from "@/lib/monde";
import LoreFixe from "./LoreFixe";
import JournalMonde from "./JournalMonde";

export default function Eirval() {
  const navigate = useNavigate();
  const { types } = useTypesEntite();
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const textes = useLiveQuery(() => db.textes.filter((t) => !t.archive).toArray(), []) ?? [];

  const motsScenes = scenes.reduce(
    (total, s) => total + s.segments.reduce((t, seg) => t + (seg.texte.trim() ? seg.texte.trim().split(/\s+/).length : 0), 0),
    0,
  );
  const motsTextes = textes.reduce((total, t) => total + motsDuTexte(t), 0);

  return (
    <div className="ecran conteneur">
      <LoreFixe />

      <div
        className="carte-ui ligne-entre"
        style={{ marginTop: 12, cursor: "pointer" }}
        onClick={() => navigate(`/fiche/${ID_MONDE}`)}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <CalendarClock size={16} strokeWidth={1.75} />
          Fiche d'Eirval — calendrier, régions, notes détaillées
        </span>
        <ChevronRight size={16} strokeWidth={1.75} />
      </div>

      <JournalMonde />

      <div className="trait-orne" />

      <div className="titre-h2">Codex</div>
      <div className="grille-tuiles" style={{ marginBottom: 24 }}>
        {types.map((t) => (
          <div key={t.id} className="tuile-codex" onClick={() => navigate(`/codex?type=${t.id}`)}>
            <IconeType type={t.id} symbole={t.symbole} size={22} />
            {t.nom}
          </div>
        ))}
        <div className="tuile-codex" onClick={() => navigate("/codex?type=lieu&niveau=ville")}>
          <Landmark size={22} strokeWidth={1.6} />
          Villes
        </div>
      </div>

      <div className="titre-h2">L'état d'Eirval</div>
      <div className="grille-stats">
        <div className="stat-tuile">
          <span className="valeur">{motsScenes + motsTextes}</span>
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
