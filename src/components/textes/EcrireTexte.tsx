import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { creerTexte, sauvegarderTexte, nouveauChapitre, archiverTexte } from "@/lib/textes";
import { CATEGORIES_SUGGEREES, motsDuTexte, type Texte } from "@/types/textes";
import EditeurTexte from "@/components/ecrire/EditeurTexte";
import { trouverEntiteParNom, creerEntiteEnLigne } from "@/lib/liens";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import type { Entite } from "@/types/entites";

export default function EcrireTexte() {
  const { texteId } = useParams<{ texteId: string }>();
  const navigate = useNavigate();
  const { ids: TYPES, labelDe } = useTypesEntite();

  const [texte, setTexte] = useState<Texte | null>(null);
  const [chapitreCourant, setChapitreCourant] = useState(0);
  const [sommaireOuvert, setSommaireOuvert] = useState(false);
  const [aCreer, setACreer] = useState<string | null>(null);
  const texteRef = useRef<Texte | null>(null);
  const chargeRef = useRef<string | null>(null);
  const creationRef = useRef(false);

  const entiteIdLiee = texte?.entiteId;
  const entiteLiee = useLiveQuery<Entite | undefined>(
    () => (entiteIdLiee ? db.entites.get(entiteIdLiee) : Promise.resolve<Entite | undefined>(undefined)),
    [entiteIdLiee],
  );

  useEffect(() => {
    if (texteId === "nouveau" && !creationRef.current) {
      creationRef.current = true;
      creerTexte().then((t) => {
        creationRef.current = false;
        navigate(`/texte/${t.id}`, { replace: true });
      });
    }
    if (texteId !== "nouveau") creationRef.current = false;
  }, [texteId, navigate]);

  useEffect(() => {
    if (!texteId || texteId === "nouveau") return;
    if (chargeRef.current === texteId) return;
    chargeRef.current = texteId;
    db.textes.get(texteId).then((t) => {
      if (t) {
        texteRef.current = t;
        setTexte(t);
      }
    });
  }, [texteId]);

  useEffect(() => {
    if (!texte) return;
    const h = setTimeout(() => sauvegarderTexte(texte), 400);
    return () => clearTimeout(h);
  }, [texte]);

  function maj(updater: (prev: Texte) => Texte) {
    setTexte((prev) => {
      if (!prev) return prev;
      const suivant = updater(prev);
      texteRef.current = suivant;
      return suivant;
    });
  }

  async function surLien(nom: string, entiteId: string | null) {
    if (entiteId) return;
    const existante = await trouverEntiteParNom(nom);
    if (!existante) setACreer(nom);
  }

  if (!texte) return null;

  const chapitres = [...texte.chapitres].sort((a, b) => a.ordre - b.ordre);
  const courant = chapitres[chapitreCourant] ?? chapitres[0];

  return (
    <div className="ecran conteneur">
      <div className="ligne-entre" style={{ marginBottom: 8 }}>
        <button className="bouton" onClick={() => navigate("/bibliotheque")}>
          ← Bibliothèque
        </button>
        <span className="texte-att">{motsDuTexte(texte)} mots</span>
      </div>

      <input
        className="champ"
        style={{ fontFamily: "var(--police-titre)", fontSize: "1.3rem", marginBottom: 8 }}
        value={texte.titre}
        placeholder="Titre"
        onChange={(e) => maj((p) => ({ ...p, titre: e.target.value }))}
      />

      <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
        <input
          className="champ"
          list="categories-texte"
          value={texte.categorie}
          placeholder="Catégorie"
          onChange={(e) => maj((p) => ({ ...p, categorie: e.target.value }))}
        />
        <datalist id="categories-texte">
          {CATEGORIES_SUGGEREES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>

      {entiteLiee && (
        <div className="pastille" style={{ marginBottom: 12, cursor: "pointer" }} onClick={() => navigate(`/fiche/${entiteLiee.id}`)}>
          📎 Contenu de « {entiteLiee.nom} » · {labelDe(entiteLiee.type)}
        </div>
      )}

      <div className="ligne-entre" style={{ marginBottom: 8 }}>
        <button className="bouton" onClick={() => setSommaireOuvert((o) => !o)}>
          ☰ Chapitre {chapitreCourant + 1} / {chapitres.length}
        </button>
        <button
          className="bouton"
          onClick={() => {
            maj((p) => ({ ...p, chapitres: [...p.chapitres, nouveauChapitre(p.chapitres.length)] }));
            setChapitreCourant(chapitres.length);
          }}
        >
          + Chapitre
        </button>
      </div>

      {sommaireOuvert && (
        <div className="carte-ui" style={{ marginBottom: 12 }}>
          <div className="liste-simple">
            {chapitres.map((c, i) => (
              <div
                key={c.id}
                className="arbre-noeud"
                style={i === chapitreCourant ? { background: "var(--fond-survol)" } : undefined}
                onClick={() => {
                  setChapitreCourant(i);
                  setSommaireOuvert(false);
                }}
              >
                {i + 1}. {c.titre || "Sans titre"}
              </div>
            ))}
          </div>
        </div>
      )}

      {courant && (
        <>
          <input
            className="champ"
            style={{ marginBottom: 8 }}
            value={courant.titre}
            placeholder={`Titre du chapitre ${chapitreCourant + 1}`}
            onChange={(e) =>
              maj((p) => ({
                ...p,
                chapitres: p.chapitres.map((c) => (c.id === courant.id ? { ...c, titre: e.target.value } : c)),
              }))
            }
          />
          <EditeurTexte
            key={courant.id}
            valeur={courant.texte}
            placeholder="Raconte…"
            onChange={(v) =>
              maj((p) => ({
                ...p,
                chapitres: p.chapitres.map((c) => (c.id === courant.id ? { ...c, texte: v } : c)),
              }))
            }
            onLienChoisi={surLien}
          />
        </>
      )}

      {aCreer && (
        <div className="carte-ui" style={{ marginTop: 12 }}>
          <div style={{ marginBottom: 8 }}>
            Créer « {aCreer} » comme :
          </div>
          <div className="grille-2">
            {TYPES.map((t) => (
              <button
                key={t}
                className="bouton"
                onClick={async () => {
                  await creerEntiteEnLigne(aCreer, t);
                  setACreer(null);
                }}
              >
                {labelDe(t)}
              </button>
            ))}
          </div>
          <button className="bouton" style={{ marginTop: 8 }} onClick={() => setACreer(null)}>
            Plus tard
          </button>
        </div>
      )}

      <div className="ligne-entre" style={{ marginTop: 20 }}>
        <button
          className="bouton"
          onClick={async () => {
            if (chapitres.length <= 1) return;
            if (!confirm("Supprimer ce chapitre ?")) return;
            maj((p) => ({ ...p, chapitres: p.chapitres.filter((c) => c.id !== courant.id) }));
            setChapitreCourant(0);
          }}
          disabled={chapitres.length <= 1}
        >
          Supprimer le chapitre
        </button>
        <button
          className="bouton"
          onClick={async () => {
            await archiverTexte(texte.id);
            navigate("/bibliotheque");
          }}
        >
          Archiver le texte
        </button>
      </div>
    </div>
  );
}
