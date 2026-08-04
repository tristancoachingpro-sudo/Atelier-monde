import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { motsDuTexte } from "@/types/textes";

export default function Bibliotheque() {
  const navigate = useNavigate();
  const [filtre, setFiltre] = useState("");
  const [q, setQ] = useState("");

  const textes = useLiveQuery(() => db.textes.filter((t) => !t.archive).toArray(), []) ?? [];
  const entites = useLiveQuery(() => db.entites.toArray(), []) ?? [];

  const categories = [...new Set(textes.map((t) => t.categorie).filter(Boolean))].sort();

  const ql = q.trim().toLowerCase();
  const visibles = textes
    .filter((t) => (!filtre || t.categorie === filtre))
    .filter(
      (t) =>
        !ql ||
        t.titre.toLowerCase().includes(ql) ||
        t.chapitres.some((c) => c.texte.toLowerCase().includes(ql) || c.titre.toLowerCase().includes(ql)),
    )
    .sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Bibliothèque</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        Les écrits longs de ton univers : histoires suivies, mais aussi les livres, journaux et
        grimoires qui existent <em>dans</em> le monde.
      </p>

      <button className="bouton bouton-accent" style={{ marginBottom: 12 }} onClick={() => navigate("/texte/nouveau")}>
        + Nouveau texte
      </button>

      <input
        className="champ"
        placeholder="Chercher dans les textes…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={{ marginBottom: 12 }}
      />

      {categories.length > 0 && (
        <div className="grille-2" style={{ marginBottom: 16 }}>
          <button
            className="bouton"
            style={!filtre ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => setFiltre("")}
          >
            Tout
          </button>
          {categories.map((c) => (
            <button
              key={c}
              className="bouton"
              style={filtre === c ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
              onClick={() => setFiltre(c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className="liste-simple">
        {visibles.length === 0 && (
          <div className="texte-att">
            {textes.length === 0
              ? "Aucun texte. Un texte n'a ni lieu ni date : c'est fait pour raconter long."
              : "Rien ne correspond."}
          </div>
        )}
        {visibles.map((t) => {
          const entite = t.entiteId ? entites.find((e) => e.id === t.entiteId) : undefined;
          return (
            <div
              key={t.id}
              className="carte-ui"
              style={{ cursor: "pointer" }}
              onClick={() => navigate(`/texte/${t.id}`)}
            >
              <div className="ligne-entre">
                <span style={{ fontFamily: "var(--police-titre)", fontSize: "1.05rem" }}>{t.titre}</span>
                <span className="texte-att">{t.categorie}</span>
              </div>
              <div className="texte-att">
                {t.chapitres.length} chapitre(s) · {motsDuTexte(t)} mots
                {entite && ` · dans « ${entite.nom} »`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
