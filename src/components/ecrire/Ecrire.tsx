import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Users, Gauge, Plus, AtSign } from "lucide-react";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import {
  creerScene,
  sauvegarderScene,
  nouveauSegment,
  definirPresence,
  retirerPresence,
  archiverScene,
  estSceneVierge,
  supprimerSceneDefinitivement,
} from "@/lib/scenes";
import { creerEntiteEnLigne, trouverEntiteParNom } from "@/lib/liens";
import { controlerSegment } from "@/lib/controles";
import type { Scene, Segment, RolePresence } from "@/types/scenes";
import { estBrouillon } from "@/types/scenes";
import type { DateJeu } from "@/types/temps";
import type { Refus } from "@/types/refus";
import type { TypeEntite } from "@/types/entites";

import EditeurTexte, { type EditeurTexteHandle } from "./EditeurTexte";
import MarqueurSegment from "./MarqueurSegment";
import PanneauEntitesSegment from "./PanneauEntitesSegment";
import ZoneConsequences from "./ZoneConsequences";
import AvertissementsSegment from "./AvertissementsSegment";
import EcranRefus from "@/components/refus/EcranRefus";
import { useRoue } from "@/state/RoueContext";
import type { CibleLien } from "@/editor/liensExtension";
import SelecteurEntite from "@/components/entite/SelecteurEntite";

export default function Ecrire() {
  const { sceneId } = useParams<{ sceneId: string }>();
  const navigate = useNavigate();
  const { ouvrirRoue } = useRoue();
  const [scene, setScene] = useState<Scene | null>(null);
  const [panneauOuvertPour, setPanneauOuvertPour] = useState<number | null>(null);
  const [refus, setRefus] = useState<Refus | null>(null);
  const [enAttente, setEnAttente] = useState<Record<number, { nom: string }[]>>({});
  const [creationArc, setCreationArc] = useState(false);
  const [titreNouvelArc, setTitreNouvelArc] = useState("");
  const [insererEntitePour, setInsererEntitePour] = useState<number | null>(null);
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive).toArray(), []) ?? [];
  const chargeIdRef = useRef<string | null>(null);
  const creationEnCoursRef = useRef(false);
  const sceneRef = useRef<Scene | null>(null);
  const editeursRef = useRef<Map<number, EditeurTexteHandle>>(new Map());

  useEffect(() => {
    if (sceneId === "nouvelle" && !creationEnCoursRef.current) {
      creationEnCoursRef.current = true;
      creerScene().then((s) => {
        creationEnCoursRef.current = false;
        navigate(`/ecrire/${s.id}`, { replace: true });
      });
    }
    if (sceneId !== "nouvelle") creationEnCoursRef.current = false;
  }, [sceneId, navigate]);

  useEffect(() => {
    if (!sceneId || sceneId === "nouvelle") return;
    if (chargeIdRef.current === sceneId) return;
    chargeIdRef.current = sceneId;
    db.scenes.get(sceneId).then((s) => {
      if (s) {
        sceneRef.current = s;
        setScene(s);
      }
    });
  }, [sceneId]);

  useEffect(() => {
    if (!scene) return;
    const t = setTimeout(() => {
      sauvegarderScene(scene);
    }, 400);
    return () => clearTimeout(t);
  }, [scene]);

  // Nettoyage à l'abandon : au changement de scène ou à la sortie de l'écran, une scène jamais
  // touchée (ouverte par l'onglet Écrire puis quittée sans rien écrire) disparaît plutôt que de
  // s'accumuler en brouillon fantôme. Si l'utilisateur a écrit quelque chose, on force la
  // sauvegarde immédiate au lieu d'attendre le minuteur de 400 ms, qu'un démontage annule.
  useEffect(() => {
    return () => {
      const s = sceneRef.current;
      if (!s) return;
      if (estSceneVierge(s)) {
        supprimerSceneDefinitivement(s.id).catch(() => {});
      } else {
        sauvegarderScene(s).catch(() => {});
      }
    };
  }, [sceneId]);

  const updateScene = useCallback((updater: (prev: Scene) => Scene) => {
    setScene((prev) => {
      if (!prev) return prev;
      const suivant = updater(prev);
      sceneRef.current = suivant;
      return suivant;
    });
  }, []);

  const remplacerSegment = useCallback(
    (ordre: number, seg: Segment) => {
      updateScene((prev) => ({ ...prev, segments: prev.segments.map((s) => (s.ordre === ordre ? seg : s)) }));
    },
    [updateScene],
  );

  async function tenterMiseAJourSegment(ordre: number, segCandidat: Segment): Promise<boolean> {
    const sceneActuelle = sceneRef.current;
    if (!sceneActuelle) return false;
    const { blocages } = await controlerSegment(sceneActuelle, segCandidat);
    if (blocages.length > 0) {
      setRefus(blocages[0]);
      return false;
    }
    remplacerSegment(ordre, segCandidat);
    return true;
  }

  function segmentActuel(ordre: number): Segment | undefined {
    return sceneRef.current?.segments.find((s) => s.ordre === ordre);
  }

  async function handleLienChoisi(ordre: number, nom: string, id: string | null, cible: CibleLien) {
    // renvoyer à une scène ou à un texte depuis une scène est permis, mais cela ne crée
    // aucune présence : seules les entités peuplent un segment.
    if (cible === "scene" || cible === "texte") return;

    if (id) {
      await ajouterPresence(ordre, id, "present");
      return;
    }
    const existante = await trouverEntiteParNom(nom);
    if (existante) {
      await ajouterPresence(ordre, existante.id, "present");
      return;
    }
    setEnAttente((prev) => ({ ...prev, [ordre]: [...(prev[ordre] ?? []), { nom }] }));
    setPanneauOuvertPour(ordre);
  }

  /** insertion depuis la barre d'outils (bouton + Entité) plutôt qu'en tapant [[ : même résultat
   * que l'autocomplétion, sans avoir à taper sur mobile. */
  async function insererEntiteDansSegment(ordre: number, id: string) {
    const entite = await db.entites.get(id);
    if (!entite) return;
    editeursRef.current.get(ordre)?.inserer(`[[${entite.nom}]]`);
    setInsererEntitePour(null);
    await handleLienChoisi(ordre, entite.nom, entite.id, "entite");
  }

  async function resoudreCreation(ordre: number, nom: string, type: TypeEntite) {
    const entite = await creerEntiteEnLigne(nom, type);
    setEnAttente((prev) => ({ ...prev, [ordre]: (prev[ordre] ?? []).filter((e) => e.nom !== nom) }));
    await ajouterPresence(ordre, entite.id, "present");
  }

  async function ajouterPresence(ordre: number, entiteId: string, role: RolePresence) {
    const seg = segmentActuel(ordre);
    if (!seg) return;
    const copie: Segment = { ...seg, presences: [...seg.presences] };
    definirPresence(copie, entiteId, role);
    const ok = await tenterMiseAJourSegment(ordre, copie);
    if (!ok) {
      // en cas de blocage, on retire la présence "présent" proposée : elle reste "mentionné" possible
      const fallback: Segment = { ...seg, presences: [...seg.presences] };
      definirPresence(fallback, entiteId, "mentionne");
      remplacerSegment(ordre, fallback);
    }
  }

  async function changerRole(ordre: number, entiteId: string, role: RolePresence) {
    const seg = segmentActuel(ordre);
    if (!seg) return;
    const copie: Segment = { ...seg, presences: [...seg.presences] };
    definirPresence(copie, entiteId, role);
    await tenterMiseAJourSegment(ordre, copie);
  }

  function retirer(ordre: number, entiteId: string) {
    const seg = segmentActuel(ordre);
    if (!seg) return;
    const copie: Segment = { ...seg, presences: [...seg.presences] };
    retirerPresence(copie, entiteId);
    remplacerSegment(ordre, copie);
  }

  async function changerLieuDate(ordre: number, lieuId: string, date: DateJeu) {
    const seg = segmentActuel(ordre);
    if (!seg) return;
    const copie: Segment = { ...seg, lieuId, date };
    await tenterMiseAJourSegment(ordre, copie);
  }

  function ajouterSegment() {
    updateScene((prev) => {
      const dernier = prev.segments[prev.segments.length - 1];
      const nouveau = nouveauSegment(prev.segments.length, dernier?.lieuId, dernier?.date);
      return { ...prev, segments: [...prev.segments, nouveau] };
    });
  }

  if (!scene) return null;

  const brouillon = estBrouillon(scene);

  return (
    <div className="ecran conteneur">
      {brouillon && (
        <div className="pastille" style={{ marginBottom: 12 }}>
          Brouillon — aucun contrôle tant que lieu et date manquent
        </div>
      )}

      <input
        className="champ"
        style={{ fontFamily: "var(--police-titre)", fontSize: "1.3rem", marginBottom: 8 }}
        value={scene.titre}
        placeholder="Titre de la scène"
        onChange={(e) => updateScene((prev) => ({ ...prev, titre: e.target.value }))}
      />

      {!creationArc ? (
        <select
          className="champ"
          style={{ marginBottom: 12 }}
          value={scene.arcId ?? ""}
          onChange={(e) => {
            if (e.target.value === "__nouveau__") {
              setCreationArc(true);
              return;
            }
            updateScene((prev) => ({ ...prev, arcId: e.target.value || undefined }));
          }}
        >
          <option value="">Aucun arc</option>
          {arcs.map((a) => (
            <option key={a.id} value={a.id}>
              {a.titre}
            </option>
          ))}
          <option value="__nouveau__">+ Nouvel arc…</option>
        </select>
      ) : (
        <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
          <input
            className="champ"
            autoFocus
            placeholder="Titre du nouvel arc"
            value={titreNouvelArc}
            onChange={(e) => setTitreNouvelArc(e.target.value)}
          />
          <button
            className="bouton bouton-accent"
            disabled={!titreNouvelArc.trim()}
            onClick={async () => {
              const now = maintenant();
              const id = genId();
              await db.arcs.add({
                id,
                titre: titreNouvelArc.trim(),
                scenesOrdonnees: [],
                statut: "en cours",
                archive: false,
                creeLe: now,
                modifieLe: now,
              });
              updateScene((prev) => ({ ...prev, arcId: id }));
              setCreationArc(false);
              setTitreNouvelArc("");
            }}
          >
            OK
          </button>
          <button className="bouton" onClick={() => setCreationArc(false)}>
            Annuler
          </button>
        </div>
      )}

      {scene.segments.map((seg) => (
        <div key={seg.ordre}>
          <MarqueurSegment
            lieuId={seg.lieuId}
            date={seg.date}
            onChange={(l, d) => changerLieuDate(seg.ordre, l, d)}
            ouvrirParDefaut={seg.ordre === 0 && !seg.lieuId}
          />
          <div style={{ marginBottom: 4 }}>
            <button className="bouton" onClick={() => setInsererEntitePour(seg.ordre)}>
              <AtSign size={14} strokeWidth={1.75} />
              Entité
            </button>
          </div>
          <EditeurTexte
            ref={(instance) => {
              if (instance) editeursRef.current.set(seg.ordre, instance);
              else editeursRef.current.delete(seg.ordre);
            }}
            valeur={seg.texte}
            placeholder={seg.ordre === 0 ? "Il était une fois…" : "…"}
            onChange={(texte) => remplacerSegment(seg.ordre, { ...seg, texte })}
            onLienChoisi={(nom, id, cible) => handleLienChoisi(seg.ordre, nom, id, cible)}
            sceneCouranteId={scene.id}
          />
          {insererEntitePour === seg.ordre && (
            <>
              <div className="tiroir-fond" onClick={() => setInsererEntitePour(null)} />
              <div className="feuille-basse">
                <div className="titre-h2" style={{ marginBottom: 8 }}>
                  Insérer une entité
                </div>
                <SelecteurEntite
                  onChoisir={(id) => insererEntiteDansSegment(seg.ordre, id)}
                  onAnnuler={() => setInsererEntitePour(null)}
                />
              </div>
            </>
          )}
          <div className="ligne-entre" style={{ marginTop: 8 }}>
            <button className="bouton" onClick={() => setPanneauOuvertPour(seg.ordre)}>
              <Users size={15} strokeWidth={1.75} />
              Entités ({seg.presences.length})
            </button>
            <button
              className="bouton"
              onClick={() =>
                ouvrirRoue({ entiteIds: seg.presences.filter((p) => p.role === "present").map((p) => p.entiteId) })
              }
            >
              <Gauge size={15} strokeWidth={1.75} />
              Comparer
            </button>
          </div>
          <AvertissementsSegment scene={scene} segment={seg} />
          <ZoneConsequences
            sceneId={scene.id}
            segmentOrdre={seg.ordre}
            lieuId={seg.lieuId}
            date={seg.date}
            presences={seg.presences}
            onRefus={setRefus}
          />

          {panneauOuvertPour === seg.ordre && (
            <PanneauEntitesSegment
              presences={seg.presences}
              enAttente={enAttente[seg.ordre] ?? []}
              onChangerRole={(id, role) => changerRole(seg.ordre, id, role)}
              onRetirer={(id) => retirer(seg.ordre, id)}
              onResoudreCreation={(nom, type) => resoudreCreation(seg.ordre, nom, type)}
              onFermer={() => setPanneauOuvertPour(null)}
            />
          )}
        </div>
      ))}

      <div className="ligne-entre" style={{ marginTop: 16 }}>
        <button className="bouton" onClick={ajouterSegment}>
          <Plus size={15} strokeWidth={1.75} />
          Nouveau segment
        </button>
        <button
          className="bouton"
          onClick={async () => {
            await archiverScene(scene.id);
            navigate("/");
          }}
        >
          Archiver la scène
        </button>
      </div>

      {refus && <EcranRefus refus={refus} onFermer={() => setRefus(null)} />}
    </div>
  );
}
