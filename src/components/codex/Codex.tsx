import { useNavigate, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Star } from "lucide-react";
import { db } from "@/db/db";
import type { TypeEntite } from "@/types/entites";
import EntiteCliquable from "@/components/entite/EntiteCliquable";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { IconeType } from "@/lib/iconesTypes";
import { ID_MONDE } from "@/lib/monde";

export default function Codex() {
  const { labelDe, symboleDe, ids: TYPES } = useTypesEntite();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filtre = (searchParams.get("type") as TypeEntite | null) ?? "";
  const niveau = searchParams.get("niveau");

  const entites = useLiveQuery(() => db.entites.filter((e) => e.id !== ID_MONDE && !e.archive).toArray(), []) ?? [];
  const epingles = entites.filter((e) => e.epingle).sort((a, b) => a.nom.localeCompare(b.nom));

  let filtrees = filtre ? entites.filter((e) => e.type === filtre) : entites;
  if (niveau) filtrees = filtrees.filter((e) => e.niveau === niveau);

  function choisirFiltre(t: TypeEntite | "") {
    if (!t) setSearchParams({});
    else setSearchParams({ type: t });
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Codex</h1>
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
