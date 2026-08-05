import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { normaliser } from "@/lib/normaliser";
import { creerEntite } from "@/lib/entites";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { IconeType } from "@/lib/iconesTypes";
import { ID_MONDE } from "@/lib/monde";
import type { Entite, TypeEntite } from "@/types/entites";

interface Props {
  /** id sélectionné */
  valeur?: string;
  onChoisir: (id: string) => void;
  /** undefined = tous les types */
  typesAutorises?: TypeEntite[];
  /** ex: soi-même, sa propre descendance */
  exclureIds?: string[];
  autoriserCreation?: boolean;
  typeParDefautCreation?: TypeEntite;
  placeholder?: string;
  onAnnuler?: () => void;
}

const LIMITE_RESULTATS = 30;
const NB_RECENTES = 8;

/** Sélecteur d'entité unique de l'app : recherche, filtres par type, création en ligne.
 * Remplace tout `<select>` brut listant les entités — inutilisable au-delà d'une trentaine. */
export default function SelecteurEntite({
  valeur,
  onChoisir,
  typesAutorises,
  exclureIds,
  autoriserCreation = true,
  typeParDefautCreation,
  placeholder = "Chercher une entité…",
  onAnnuler,
}: Props) {
  const { labelDe, ids: TOUS_TYPES } = useTypesEntite();
  const typesDisponibles = typesAutorises && typesAutorises.length > 0 ? typesAutorises : TOUS_TYPES;

  const [recherche, setRecherche] = useState("");
  const [filtreType, setFiltreType] = useState<TypeEntite | "">("");
  const [surbrillance, setSurbrillance] = useState(0);
  const [creationOuverte, setCreationOuverte] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const exclureCle = (exclureIds ?? []).join(",");
  const exclus = useMemo(() => new Set([ID_MONDE, ...(exclureIds ?? [])]), [exclureCle]);

  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const actuelle = useLiveQuery(() => (valeur ? db.entites.get(valeur) : undefined), [valeur]);

  const candidats = entites.filter((e) => !exclus.has(e.id) && typesDisponibles.includes(e.type));

  const q = normaliser(recherche);
  const filtresParType = filtreType ? candidats.filter((e) => e.type === filtreType) : candidats;

  let resultats: Entite[];
  let titreListe: string;
  if (!q) {
    const epingles = filtresParType.filter((e) => e.epingle);
    const idsEpingles = new Set(epingles.map((e) => e.id));
    const recentes = [...filtresParType]
      .filter((e) => !idsEpingles.has(e.id))
      .sort((a, b) => b.modifieLe.localeCompare(a.modifieLe))
      .slice(0, NB_RECENTES);
    resultats = [...epingles, ...recentes];
    titreListe = "Récentes";
  } else {
    resultats = filtresParType
      .filter((e) => normaliser(e.nom).includes(q) || e.alias.some((a) => normaliser(a).includes(q)))
      .sort((a, b) => {
        const score = (e: Entite) => {
          const nom = normaliser(e.nom);
          if (nom === q) return 0;
          if (nom.startsWith(q)) return 1;
          if (e.alias.some((al) => normaliser(al) === q)) return 2;
          return 3;
        };
        return score(a) - score(b) || a.nom.localeCompare(b.nom);
      });
    titreListe = "Résultats";
  }
  resultats = resultats.slice(0, LIMITE_RESULTATS);

  const correspondanceExacte = q.length > 0 && candidats.some((e) => normaliser(e.nom) === q);
  const montrerCreation = autoriserCreation && q.length > 0 && !correspondanceExacte;
  const nbLignes = resultats.length + (montrerCreation ? 1 : 0);

  useEffect(() => {
    setSurbrillance(0);
  }, [recherche, filtreType]);

  async function creerEtChoisir(type: TypeEntite) {
    const entite = await creerEntite({ type, nom: recherche.trim() });
    setCreationOuverte(false);
    setRecherche("");
    onChoisir(entite.id);
  }

  function declencherCreation() {
    if (typesDisponibles.length === 1) {
      creerEtChoisir(typesDisponibles[0]);
    } else {
      setCreationOuverte(true);
    }
  }

  function choisir(e: Entite) {
    setRecherche("");
    onChoisir(e.id);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSurbrillance((s) => Math.min(s + 1, Math.max(nbLignes - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSurbrillance((s) => Math.max(s - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (surbrillance < resultats.length) {
        const cible = resultats[surbrillance];
        if (cible) choisir(cible);
      } else if (montrerCreation) {
        declencherCreation();
      }
    } else if (e.key === "Escape") {
      onAnnuler?.();
    }
  }

  const typesPourGrille = typesDisponibles;

  return (
    <div>
      {actuelle && !q && (
        <div className="texte-att" style={{ marginBottom: 6 }}>
          Actuel : {actuelle.nom}
        </div>
      )}

      {creationOuverte ? (
        <div>
          <div className="texte-att" style={{ marginBottom: 8 }}>
            Créer « {recherche.trim()} » comme…
          </div>
          <div className="grille-2" style={{ marginBottom: 12 }}>
            {typesPourGrille.map((t) => (
              <button
                key={t}
                className="bouton"
                style={t === typeParDefautCreation ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                onClick={() => creerEtChoisir(t)}
              >
                {labelDe(t)}
              </button>
            ))}
          </div>
          <button className="bouton" onClick={() => setCreationOuverte(false)}>
            Retour
          </button>
        </div>
      ) : (
        <>
          <input
            ref={inputRef}
            className="champ"
            autoFocus
            placeholder={placeholder}
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            onKeyDown={onKeyDown}
            style={{ marginBottom: 8 }}
          />

          {(typesAutorises === undefined || typesAutorises.length > 1) && (
            <div className="liste-simple" style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 8 }}>
              <button
                className="pastille"
                style={
                  !filtreType
                    ? { borderColor: "var(--accent)", color: "var(--accent)", border: "1px solid var(--accent)" }
                    : { border: "1px solid transparent" }
                }
                onClick={() => setFiltreType("")}
              >
                Tout
              </button>
              {typesDisponibles.map((t) => (
                <button
                  key={t}
                  className="pastille"
                  style={
                    filtreType === t
                      ? { borderColor: "var(--accent)", color: "var(--accent)", border: "1px solid var(--accent)" }
                      : { border: "1px solid transparent" }
                  }
                  onClick={() => setFiltreType(t)}
                >
                  {labelDe(t)}
                </button>
              ))}
            </div>
          )}

          {!q && <div className="texte-att" style={{ marginBottom: 4 }}>{titreListe}</div>}

          <div className="liste-simple scroll-x" style={{ maxHeight: 260, overflowY: "auto" }}>
            {resultats.map((e, i) => (
              <div
                key={e.id}
                className="arbre-noeud"
                style={{
                  cursor: "pointer",
                  justifyContent: "space-between",
                  background: i === surbrillance ? "var(--fond-survol)" : undefined,
                  minHeight: 40,
                }}
                onMouseEnter={() => setSurbrillance(i)}
                onClick={() => choisir(e)}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                  {e.imageDataUrl ? (
                    <img
                      src={e.imageDataUrl}
                      alt=""
                      style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                    />
                  ) : (
                    <IconeType type={e.type} size={15} />
                  )}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.nom}</span>
                </span>
                <span className="texte-att">{labelDe(e.type)}</span>
              </div>
            ))}

            {resultats.length === 0 && (
              <div className="texte-att" style={{ padding: "6px 4px" }}>
                Aucune entité.
              </div>
            )}

            {montrerCreation && (
              <div
                className="arbre-noeud"
                style={{
                  cursor: "pointer",
                  color: "var(--accent)",
                  minHeight: 40,
                  background: resultats.length === surbrillance ? "var(--fond-survol)" : undefined,
                }}
                onMouseEnter={() => setSurbrillance(resultats.length)}
                onClick={declencherCreation}
              >
                + Créer « {recherche.trim()} »
              </div>
            )}
          </div>

          {onAnnuler && (
            <div className="ligne-entre" style={{ marginTop: 12 }}>
              <button className="bouton" onClick={onAnnuler}>
                Annuler
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
