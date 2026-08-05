import { useNavigate, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Star, Table2 } from "lucide-react";
import { db } from "@/db/db";
import type { TypeEntite } from "@/types/entites";
import EntiteCliquable from "@/components/entite/EntiteCliquable";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { IconeType } from "@/lib/iconesTypes";
import { ID_MONDE } from "@/lib/monde";
import { tagsPopulaires } from "@/lib/entites";

export default function Codex() {
  const { labelDe, symboleDe, ids: TYPES } = useTypesEntite();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filtre = (searchParams.get("type") as TypeEntite | null) ?? "";
  const niveau = searchParams.get("niveau");
  const tagActif = searchParams.get("tag") ?? "";
  const tagsFrequents = useLiveQuery(() => tagsPopulaires(15), []) ?? [];

  const entites = useLiveQuery(() => db.entites.filter((e) => e.id !== ID_MONDE && !e.archive).toArray(), []) ?? [];
  const epingles = entites.filter((e) => e.epingle).sort((a, b) => a.nom.localeCompare(b.nom));

  let filtrees = filtre ? entites.filter((e) => e.type === filtre) : entites;
  if (niveau) filtrees = filtrees.filter((e) => e.niveau === niveau);
  if (tagActif) filtrees = filtrees.filter((e) => (e.tags ?? []).includes(tagActif));

  function choisirFiltre(t: TypeEntite | "") {
    const params = new URLSearchParams(searchParams);
    params.delete("niveau");
    if (t) params.set("type", t);
    else params.delete("type");
    setSearchParams(params);
  }

  function choisirTag(t: string) {
    const params = new URLSearchParams(searchParams);
    if (t && t !== tagActif) params.set("tag", t);
    else params.delete("tag");
    setSearchParams(params);
  }

  return (
    <div className="ecran conteneur">
      <div className="ligne-entre">
        <h1 className="titre-h1">Codex</h1>
        <button className="bouton" onClick={() => navigate("/tableau")}>
          <Table2 size={14} strokeWidth={1.75} />
          Vue tableau
        </button>
      </div>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        L'univers tel qu'il est, maintenant. Lecture seule.
      </p>

      {epingles.length > 0 && (
        <div className="codex-epingles">
          {epingles.map((e) => (
            <EntiteCliquable key={e.id} entite={e} className="codex-epingle-item" onClic={() => navigate(`/codex/${e.id}`)}>
              <IconeType type={e.type} symbole={symboleDe(e.type)} size={20} />
              <span>{e.nom}</span>
            </EntiteCliquable>
          ))}
        </div>
      )}

      <div className="grille-2" style={{ marginBottom: 16 }}>
        <button className="bouton" style={!filtre ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => choisirFiltre("")}>
          Tout
        </button>
        {TYPES.map((t) => (
          <button key={t} className="bouton" style={filtre === t && !niveau ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => choisirFiltre(t)}>
            <IconeType type={t} symbole={symboleDe(t)} size={15} />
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
                tagActif === t
                  ? { border: "1px solid var(--accent)", color: "var(--accent)" }
                  : { border: "1px solid transparent" }
              }
              onClick={() => choisirTag(t)}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      <div className="liste-simple">
        {filtrees
          .sort((a, b) => a.nom.localeCompare(b.nom))
          .map((e) => (
            <EntiteCliquable
              key={e.id}
              entite={e}
              className="carte-ui ligne-entre"
              style={{ cursor: "pointer" }}
              onClic={() => navigate(`/codex/${e.id}`)}
            >
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {e.imageDataUrl && (
                  <img
                    src={e.imageDataUrl}
                    alt=""
                    style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                  />
                )}
                {e.epingle && <Star size={13} fill="var(--accent)" color="var(--accent)" />}
                {e.nom}
              </span>
              <span className="texte-att" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <IconeType type={e.type} symbole={symboleDe(e.type)} size={14} />
                {labelDe(e.type)}
              </span>
            </EntiteCliquable>
          ))}
        {filtrees.length === 0 && <div className="texte-att">Rien pour l'instant.</div>}
      </div>
    </div>
  );
}
