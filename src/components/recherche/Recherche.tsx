import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import type { TypeEntite } from "@/types/entites";
import EntiteCliquable from "@/components/entite/EntiteCliquable";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { ID_MONDE } from "@/lib/monde";
import { normaliser } from "@/lib/normaliser";
import { tagsPopulaires } from "@/lib/entites";


export default function Recherche() {
  const { labelDe, ids: TYPES } = useTypesEntite();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [filtre, setFiltre] = useState<TypeEntite | "">("");
  const [tagFiltre, setTagFiltre] = useState("");

  const entites = useLiveQuery(() => db.entites.filter((e) => e.id !== ID_MONDE && !e.archive).toArray(), []) ?? [];
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const textes = useLiveQuery(() => db.textes.filter((t) => !t.archive).toArray(), []) ?? [];
  const tagsFrequents = useLiveQuery(() => tagsPopulaires(15), []) ?? [];

  const ql = normaliser(q);
  const entitesTrouvees = entites.filter(
    (e) =>
      (!filtre || e.type === filtre) &&
      (!tagFiltre || (e.tags ?? []).includes(tagFiltre)) &&
      (!ql ||
        normaliser(e.nom).includes(ql) ||
        e.alias.some((a) => normaliser(a).includes(ql)) ||
        (e.tags ?? []).some((t) => normaliser(t).includes(ql))),
  );
  const scenesTrouvees = ql
    ? scenes.filter(
        (s) =>
          normaliser(s.titre).includes(ql) || s.segments.some((seg) => normaliser(seg.texte).includes(ql)),
      )
    : [];
  const textesTrouves = ql
    ? textes.filter(
        (t) =>
          normaliser(t.titre).includes(ql) ||
          t.chapitres.some((c) => normaliser(c.texte).includes(ql) || normaliser(c.titre).includes(ql)),
      )
    : [];

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Recherche</h1>
      <input className="champ" autoFocus placeholder="Chercher…" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} />

      <div className="grille-2" style={{ marginBottom: 16 }}>
        <button className="bouton" style={!filtre ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => setFiltre("")}>
          Tout
        </button>
        {TYPES.map((t) => (
          <button key={t} className="bouton" style={filtre === t ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => setFiltre(t)}>
            {labelDe(t)}
          </button>
        ))}
      </div>

      {tagsFrequents.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
          {tagsFrequents.map((t) => (
            <button
              key={t}
              className="pastille"
              style={
                tagFiltre === t
                  ? { border: "1px solid var(--accent)", color: "var(--accent)" }
                  : { border: "1px solid transparent" }
              }
              onClick={() => setTagFiltre((prev) => (prev === t ? "" : t))}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {(ql || tagFiltre) && (
        <>
          <div className="titre-h2">Entités</div>
          <div className="liste-simple" style={{ marginBottom: 16 }}>
            {entitesTrouvees.map((e) => (
              <EntiteCliquable
                key={e.id}
                entite={e}
                className="carte-ui"
                style={{ cursor: "pointer" }}
                onClic={() => navigate(`/fiche/${e.id}`)}
              >
                {e.nom} <span className="texte-att">— {labelDe(e.type)}</span>
              </EntiteCliquable>
            ))}
            {entitesTrouvees.length === 0 && <div className="texte-att">Aucune entité.</div>}
          </div>

          <div className="titre-h2">Scènes</div>
          <div className="liste-simple">
            {scenesTrouvees.map((s) => (
              <div key={s.id} className="carte-ui" style={{ cursor: "pointer" }} onClick={() => navigate(`/ecrire/${s.id}`)}>
                {s.titre}
              </div>
            ))}
            {scenesTrouvees.length === 0 && <div className="texte-att">Aucune scène.</div>}
          </div>

          <div className="titre-h2" style={{ marginTop: 16 }}>Textes</div>
          <div className="liste-simple">
            {textesTrouves.map((t) => (
              <div key={t.id} className="carte-ui" style={{ cursor: "pointer" }} onClick={() => navigate(`/texte/${t.id}`)}>
                {t.titre} <span className="texte-att">— {t.categorie}</span>
              </div>
            ))}
            {textesTrouves.length === 0 && <div className="texte-att">Aucun texte.</div>}
          </div>
        </>
      )}
    </div>
  );
}
