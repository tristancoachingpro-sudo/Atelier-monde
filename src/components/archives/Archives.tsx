import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { db } from "@/db/db";
import { restaurerEntite, supprimerDefinitivement } from "@/lib/entites";
import { restaurerScene, supprimerSceneDefinitivement } from "@/lib/scenes";
import { restaurerTexte, supprimerTexteDefinitivement } from "@/lib/textes";
import { useTypesEntite } from "@/hooks/useTypesEntite";

export default function Archives() {
  const { labelDe } = useTypesEntite();
  const navigate = useNavigate();
  const entites = useLiveQuery(() => db.entites.filter((e) => e.archive).toArray(), []) ?? [];
  const scenes = useLiveQuery(() => db.scenes.filter((s) => s.archive).toArray(), []) ?? [];
  const textes = useLiveQuery(() => db.textes.filter((t) => t.archive).toArray(), []) ?? [];

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Archives</h1>

      <div className="titre-h2">Entités</div>
      <div className="liste-simple" style={{ marginBottom: 20 }}>
        {entites.length === 0 && <div className="texte-att">Aucune entité archivée.</div>}
        {entites.map((e) => (
          <div key={e.id} className="carte-ui ligne-entre">
            <span onClick={() => navigate(`/fiche/${e.id}`)} style={{ cursor: "pointer" }}>
              {e.nom} <span className="texte-att">— {labelDe(e.type)}</span>
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button className="bouton" onClick={() => restaurerEntite(e.id)}>
                Restaurer
              </button>
              <button
                className="bouton"
                style={{ color: "var(--rouge)" }}
                onClick={() => {
                  if (confirm(`Supprimer définitivement "${e.nom}" ? Cette action est irréversible.`)) {
                    supprimerDefinitivement(e.id);
                  }
                }}
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="titre-h2">Scènes</div>
      <div className="liste-simple">
        {scenes.length === 0 && <div className="texte-att">Aucune scène archivée.</div>}
        {scenes.map((s) => (
          <div key={s.id} className="carte-ui ligne-entre">
            <span onClick={() => navigate(`/ecrire/${s.id}`)} style={{ cursor: "pointer" }}>
              {s.titre}
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button className="bouton" onClick={() => restaurerScene(s.id)}>
                Restaurer
              </button>
              <button
                className="bouton"
                style={{ color: "var(--rouge)" }}
                onClick={() => {
                  if (confirm(`Supprimer définitivement "${s.titre}" ? Cette action est irréversible.`)) {
                    supprimerSceneDefinitivement(s.id);
                  }
                }}
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="titre-h2" style={{ marginTop: 20 }}>Textes</div>
      <div className="liste-simple">
        {textes.length === 0 && <div className="texte-att">Aucun texte archivé.</div>}
        {textes.map((t) => (
          <div key={t.id} className="carte-ui ligne-entre">
            <span onClick={() => navigate(`/texte/${t.id}`)} style={{ cursor: "pointer" }}>
              {t.titre} <span className="texte-att">— {t.categorie}</span>
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <button className="bouton" onClick={() => restaurerTexte(t.id)}>
                Restaurer
              </button>
              <button
                className="bouton"
                style={{ color: "var(--rouge)" }}
                onClick={() => {
                  if (confirm(`Supprimer définitivement "${t.titre}" ? Cette action est irréversible.`)) {
                    supprimerTexteDefinitivement(t.id);
                  }
                }}
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
