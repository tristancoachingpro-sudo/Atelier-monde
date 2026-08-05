import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Paperclip, List, Plus, MapPin, Square, AtSign } from "lucide-react";
import { db } from "@/db/db";
import { creerTexte, sauvegarderTexte, nouveauChapitre, archiverTexte } from "@/lib/textes";
import { CATEGORIES_SUGGEREES, motsDuTexte, type Texte } from "@/types/textes";
import EditeurTexte, { type EditeurTexteHandle } from "@/components/ecrire/EditeurTexte";
import ChapitreScene from "./ChapitreScene";
import SelecteurScene from "./SelecteurScene";
import PanneauLiens from "./PanneauLiens";
import { trouverEntiteParNom, creerEntiteEnLigne } from "@/lib/liens";
import type { CibleLien } from "@/editor/liensExtension";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import type { Entite } from "@/types/entites";
import SelecteurEntite from "@/components/entite/SelecteurEntite";

export default function EcrireTexte() {
  const { texteId } = useParams<{ texteId: string }>();
  const navigate = useNavigate();
  const { ids: TYPES, labelDe } = useTypesEntite();

  const [texte, setTexte] = useState<Texte | null>(null);
  const [chapitreCourant, setChapitreCourant] = useState(0);
  const [sommaireOuvert, setSommaireOuvert] = useState(false);
  const [insertionScene, setInsertionScene] = useState(false);
  const [aCreer, setACreer] = useState<string | null>(null);
  const [insererEntiteOuvert, setInsererEntiteOuvert] = useState(false);
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive).toArray(), []) ?? [];
  const texteRef = useRef<Texte | null>(null);
  const chargeRef = useRef<string | null>(null);
  const creationRef = useRef(false);
  const editeurRef = useRef<EditeurTexteHandle | null>(null);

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

  /** un renvoi vers une entité, une scène ou un texte déjà existant n'a rien à créer ;
   * seul le cas « création » ouvre le choix du type. */
  async function surLien(nom: string, id: string | null, cible: CibleLien) {
    if (id || cible !== "creation") return;
    const existante = await trouverEntiteParNom(nom);
    if (!existante) setACreer(nom);
  }

  async function insererEntite(id: string) {
    const entite = await db.entites.get(id);
    if (!entite) return;
    editeurRef.current?.inserer(`[[${entite.nom}]]`);
    setInsererEntiteOuvert(false);
    await surLien(entite.nom, entite.id, "entite");
  }

  if (!texte) return null;

  const chapitres = [...texte.chapitres].sort((a, b) => a.ordre - b.ordre);
  const courant = chapitres[chapitreCourant] ?? chapitres[0];

  return (
    <div className="ecran conteneur">
      <div className="ligne-entre" style={{ marginBottom: 8 }}>
        <button className="bouton" onClick={() => navigate("/bibliotheque")}>
          <ArrowLeft size={15} strokeWidth={1.75} />
          Bibliothèque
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

      <select
        className="champ"
        style={{ marginBottom: 12 }}
        value={texte.arcId ?? ""}
        onChange={(e) => maj((p) => ({ ...p, arcId: e.target.value || undefined }))}
      >
        <option value="">Aucun arc</option>
        {arcs.map((a) => (
          <option key={a.id} value={a.id}>
            {a.titre}
          </option>
        ))}
      </select>

      {entiteLiee && (
        <div className="pastille" style={{ marginBottom: 12, cursor: "pointer" }} onClick={() => navigate(`/fiche/${entiteLiee.id}`)}>
          <Paperclip size={12} strokeWidth={1.75} /> Contenu de « {entiteLiee.nom} » · {labelDe(entiteLiee.type)}
        </div>
      )}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        <button className="bouton" onClick={() => setSommaireOuvert((o) => !o)} style={{ flex: 1 }}>
          <List size={15} strokeWidth={1.75} />
          Chapitre {chapitreCourant + 1} / {chapitres.length}
        </button>
        <button
          className="bouton"
          onClick={() => {
            maj((p) => ({ ...p, chapitres: [...p.chapitres, nouveauChapitre(p.chapitres.length)] }));
            setChapitreCourant(chapitres.length);
          }}
        >
          <Plus size={15} strokeWidth={1.75} />
          Chapitre
        </button>
        <button className="bouton" onClick={() => setInsertionScene(true)}>
          <MapPin size={15} strokeWidth={1.75} />
          Insérer une scène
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
                {c.sceneId ? <MapPin size={12} strokeWidth={1.75} style={{ display: "inline", verticalAlign: "-1px" }} /> : <Square size={9} fill="currentColor" style={{ display: "inline", verticalAlign: "1px" }} />} {i + 1}. {c.titre || "Sans titre"}
              </div>
            ))}
          </div>
        </div>
      )}

      {insertionScene && (
        <SelecteurScene
          dejaUtilisees={chapitres.map((c) => c.sceneId).filter((x): x is string => !!x)}
          onAnnuler={() => setInsertionScene(false)}
          onChoisir={(sceneId, titreScene) => {
            maj((p) => ({
              ...p,
              chapitres: [
                ...p.chapitres,
                { ...nouveauChapitre(p.chapitres.length), titre: titreScene, sceneId },
              ],
            }));
            setChapitreCourant(chapitres.length);
            setInsertionScene(false);
          }}
        />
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
          {courant.sceneId ? (
            <ChapitreScene sceneId={courant.sceneId} />
          ) : (
            <>
              <div style={{ marginBottom: 4 }}>
                <button className="bouton" onClick={() => setInsererEntiteOuvert(true)}>
                  <AtSign size={14} strokeWidth={1.75} />
                  Entité
                </button>
              </div>
              <EditeurTexte
                key={courant.id}
                ref={editeurRef}
                valeur={courant.texte}
                placeholder="Raconte… Tape [[ pour renvoyer à une entité, une scène ou un autre texte."
                onChange={(v) =>
                  maj((p) => ({
                    ...p,
                    chapitres: p.chapitres.map((c) => (c.id === courant.id ? { ...c, texte: v } : c)),
                  }))
                }
                onLienChoisi={surLien}
                texteCourantId={texte.id}
              />
              {insererEntiteOuvert && (
                <>
                  <div className="tiroir-fond" onClick={() => setInsererEntiteOuvert(false)} />
                  <div className="feuille-basse">
                    <div className="titre-h2" style={{ marginBottom: 8 }}>
                      Insérer une entité
                    </div>
                    <SelecteurEntite onChoisir={insererEntite} onAnnuler={() => setInsererEntiteOuvert(false)} />
                  </div>
                </>
              )}
              <PanneauLiens contenu={courant.texte} />
            </>
          )}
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
