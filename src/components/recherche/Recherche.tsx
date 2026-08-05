import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import type { Entite, TypeEntite } from "@/types/entites";
import EntiteCliquable from "@/components/entite/EntiteCliquable";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { ID_MONDE } from "@/lib/monde";
import { normaliser } from "@/lib/normaliser";
import { tagsPopulaires } from "@/lib/entites";
import { formaterPourAffichage } from "@/lib/valeursChamp";
import type { SectionDefinition } from "@/types/sections";

interface Extrait {
  section: string;
  avant: string;
  trouve: string;
  apres: string;
}

interface ResultatEntite {
  entite: Entite;
  rang: number; // 0 nom exact, 1 nom commence par, 2 alias, 3 tag, 4 contenu
  extrait?: Extrait;
}

function positionApproximative(texte: string, ql: string): number {
  const direct = texte.toLowerCase().indexOf(ql);
  if (direct !== -1) return direct;
  return normaliser(texte).indexOf(ql);
}

function construireExtrait(section: string, texte: string, ql: string, rayon = 60): Extrait {
  const idx = Math.max(0, positionApproximative(texte, ql));
  const longueur = Math.min(ql.length, texte.length - idx) || 1;
  const debut = Math.max(0, idx - rayon);
  const fin = Math.min(texte.length, idx + longueur + rayon);
  return {
    section,
    avant: (debut > 0 ? "…" : "") + texte.slice(debut, idx),
    trouve: texte.slice(idx, idx + longueur),
    apres: texte.slice(idx + longueur, fin) + (fin < texte.length ? "…" : ""),
  };
}

export default function Recherche() {
  const { labelDe, ids: TYPES } = useTypesEntite();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [filtre, setFiltre] = useState<TypeEntite | "">("");
  const [tagFiltre, setTagFiltre] = useState("");

  const entites = useLiveQuery(() => db.entites.filter((e) => e.id !== ID_MONDE && !e.archive).toArray(), []) ?? [];
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const textes = useLiveQuery(() => db.textes.filter((t) => !t.archive).toArray(), []) ?? [];
  const sectionDefs = useLiveQuery(() => db.sectionDefinitions.filter((s) => !s.archive).toArray(), []) ?? [];
  const tagsFrequents = useLiveQuery(() => tagsPopulaires(15), []) ?? [];

  const ql = normaliser(q);

  function sectionsDe(e: Entite): (SectionDefinition | { id: string; nom: string })[] {
    return [
      ...sectionDefs.filter((s) => s.sAppliqueA.includes(e.type)),
      ...(e.sectionsPerso ?? []),
    ];
  }

  function chercherDansEntite(e: Entite): ResultatEntite | null {
    if (filtre && e.type !== filtre) return null;
    if (tagFiltre && !(e.tags ?? []).includes(tagFiltre)) return null;
    if (!ql) return { entite: e, rang: 0 };

    const nomN = normaliser(e.nom);
    if (nomN === ql) return { entite: e, rang: 0 };
    if (nomN.startsWith(ql)) return { entite: e, rang: 1 };
    if (e.alias.some((a) => normaliser(a).includes(ql))) return { entite: e, rang: 2 };
    if ((e.tags ?? []).some((t) => normaliser(t).includes(ql))) return { entite: e, rang: 3 };
    if (nomN.includes(ql)) return { entite: e, rang: 1 };

    if (normaliser(e.notesEnVrac).includes(ql)) {
      return { entite: e, rang: 4, extrait: construireExtrait("Notes en vrac", e.notesEnVrac, ql) };
    }

    for (const s of sectionsDe(e)) {
      const champ = e.champs[s.id];
      if (!champ) continue;
      for (const r of champ.revisions) {
        const def = "typeChamp" in s ? (s as SectionDefinition) : undefined;
        const affiche = def ? formaterPourAffichage(def, r.texte) : r.texte;
        const cible = normaliser(r.texte).includes(ql) ? r.texte : affiche;
        if (normaliser(cible).includes(ql)) {
          return { entite: e, rang: 4, extrait: construireExtrait(s.nom, cible, ql) };
        }
      }
    }
    return null;
  }

  const rechercheActive = !!ql || !!tagFiltre || !!filtre;
  const entitesTrouvees = (rechercheActive ? entites.map(chercherDansEntite) : [])
    .filter((r): r is ResultatEntite => !!r)
    .sort((a, b) => a.rang - b.rang || a.entite.nom.localeCompare(b.entite.nom));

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

      {rechercheActive && (
        <>
          <div className="titre-h2">Entités</div>
          <div className="liste-simple" style={{ marginBottom: 16 }}>
            {entitesTrouvees.map(({ entite: e, extrait }) => (
              <EntiteCliquable
                key={e.id}
                entite={e}
                className="carte-ui"
                style={{ cursor: "pointer" }}
                onClic={() => navigate(`/fiche/${e.id}`)}
              >
                <div>
                  {e.nom} <span className="texte-att">— {labelDe(e.type)}</span>
                </div>
                {extrait && (
                  <div className="texte-att" style={{ marginTop: 4 }}>
                    <em>{extrait.section}</em> — {extrait.avant}
                    <strong style={{ color: "var(--texte)" }}>{extrait.trouve}</strong>
                    {extrait.apres}
                  </div>
                )}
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
