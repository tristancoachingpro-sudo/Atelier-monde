import { useNavigate, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Star } from "lucide-react";
import { db } from "@/db/db";
import { LABEL_TYPE, type TypeEntite } from "@/types/entites";
import { ICONE_TYPE } from "@/lib/iconesTypes";

const TYPES: TypeEntite[] = ["personnage", "lieu", "faction", "religion", "culture", "pouvoir", "objet", "espece", "axiome"];

export default function Codex() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filtre = (searchParams.get("type") as TypeEntite | null) ?? "";
  const niveau = searchParams.get("niveau");

  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const epingles = entites.filter((e) => e.epingle).sort((a, b) => a.nom.localeCompare(b.nom));

  let filtrees = filtre ? entites.filter((e) => e.type === filtre) : entites;
  if (niveau) filtrees = filtrees.filter((e) => e.niveau === niveau);

  function choisirFiltre(t: TypeEntite | "") {
    if (!t) {
      setSearchParams({});
    } else {
      setSearchParams({ type: t });
    }
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Codex</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        L'univers tel qu'il est, maintenant. Lecture seule.
      </p>

      {epingles.length > 0 && (
        <div className="codex-epingles">
          {epingles.map((e) => {
            const Icone = ICONE_TYPE[e.type];
            return (
              <div key={e.id} className="codex-epingle-item" onClick={() => navigate(`/codex/${e.id}`)}>
                <Icone size={20} strokeWidth={1.6} />
                <span>{e.nom}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="grille-2" style={{ marginBottom: 16 }}>
        <button className="bouton" style={!filtre ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => choisirFiltre("")}>
          Tout
        </button>
        {TYPES.map((t) => {
          const Icone = ICONE_TYPE[t];
          return (
            <button key={t} className="bouton" style={filtre === t && !niveau ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => choisirFiltre(t)}>
              <Icone size={15} strokeWidth={1.6} />
              {LABEL_TYPE[t]}
            </button>
          );
        })}
      </div>

      <div className="liste-simple">
        {filtrees
          .sort((a, b) => a.nom.localeCompare(b.nom))
          .map((e) => {
            const Icone = ICONE_TYPE[e.type];
            return (
              <div key={e.id} className="carte-ui ligne-entre" style={{ cursor: "pointer" }} onClick={() => navigate(`/codex/${e.id}`)}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {e.epingle && <Star size={13} fill="var(--accent)" color="var(--accent)" />}
                  {e.nom}
                </span>
                <span className="texte-att" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Icone size={14} strokeWidth={1.6} />
                  {LABEL_TYPE[e.type]}
                </span>
              </div>
            );
          })}
        {filtrees.length === 0 && <div className="texte-att">Rien pour l'instant.</div>}
      </div>
    </div>
  );
}
