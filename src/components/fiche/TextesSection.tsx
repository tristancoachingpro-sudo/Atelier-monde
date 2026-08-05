import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, BookOpen } from "lucide-react";
import { db } from "@/db/db";
import { creerTexte } from "@/lib/textes";
import { motsDuTexte } from "@/types/textes";
import type { Entite } from "@/types/entites";

/**
 * Les textes dont cette entité est le support : le contenu du livre qu'un personnage
 * a trouvé dans une scène s'écrit ici.
 */
export default function TextesSection({ entite }: { entite: Entite }) {
  const navigate = useNavigate();
  const textes = useLiveQuery(
    () => db.textes.where("entiteId").equals(entite.id).filter((t) => !t.archive).toArray(),
    [entite.id],
  ) ?? [];

  async function ecrireDedans() {
    const t = await creerTexte({
      titre: entite.nom,
      categorie: "Livre",
      entiteId: entite.id,
    });
    navigate(`/texte/${t.id}`);
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="ligne-entre" style={{ marginBottom: 8 }}>
        <div className="titre-h2" style={{ margin: 0 }}>
          Contenu écrit
        </div>
        <button className="bouton" onClick={ecrireDedans}>
          <Plus size={14} strokeWidth={1.75} />
          Écrire dedans
        </button>
      </div>

      {textes.length === 0 ? (
        <div className="texte-att">
          Rien d'écrit dans cette entité. Utile pour un livre, une stèle, une lettre, un grimoire :
          le texte devient son contenu réel.
        </div>
      ) : (
        <div className="liste-simple">
          {textes.map((t) => (
            <div
              key={t.id}
              className="pastille"
              style={{ cursor: "pointer", justifyContent: "space-between" }}
              onClick={() => navigate(`/texte/${t.id}`)}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <BookOpen size={13} strokeWidth={1.75} />
                {t.titre} · {t.categorie}
              </span>
              <span className="texte-att">{motsDuTexte(t)} mots</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
