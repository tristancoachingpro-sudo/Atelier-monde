import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import { creerScene, sauvegarderScene, nouveauSegment, definirPresence, retirerPresence, archiverScene } from "@/lib/scenes";
import { creerEntiteEnLigne, trouverEntiteParNom } from "@/lib/liens";
import { controlerSegment } from "@/lib/controles";
import { ajouterConnaissance, connaissancesDeSegment, supprimerConnaissance } from "@/lib/etats";
import type { Scene, Segment, RolePresence, Presence } from "@/types/scenes";
import { estBrouillon } from "@/types/scenes";
import type { DateJeu } from "@/types/temps";
import type { Refus } from "@/types/refus";
import type { TypeEntite } from "@/types/entites";

import EditeurTexte from "./EditeurTexte";
import MarqueurSegment from "./MarqueurSegment";
import PanneauEntitesSegment from "./PanneauEntitesSegment";
import ZoneConsequences from "./ZoneConsequences";
import AvertissementsSegment from "./AvertissementsSegment";
import EcranRefus from "@/components/refus/EcranRefus";
import { useRoue } from "@/state/RoueContext";
import type { CibleLien } from "@/editor/liensExtension";

export default function Ecrire() {
  const { sceneId } = useParams<{ sceneId: string }>();
  const navigate = useNavigate();
  const { ouvrirRoue } = useRoue();
  const [scene, setScene] = useState<Scene | null>(null);
  const [panneauOuvertPour, setPanneauOuvertPour] = useState<number | null>(null);
  const [refus, setRefus] = useState<{ refus: Refus; forcer: () => void } | null>(null);
  const [enAttente, setEnAttente] = useState<Record<number, { nom: string }[]>>({});
  const [creationArc, setCreationArc] = useState(false);
  const [titreNouvelArc, setTitreNouvelArc] = useState("");
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive).toArray(), []) ?? [];
  const chargeIdRef = useRef<string | null>(null);
  const creationEnCoursRef = useRef(false);
  const sceneRef = useRef<Scene | null>(null);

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
      setRefus({
        refus: blocages[0],
        forcer: () => {
          remplacerSegment(ordre, segCandidat);
          setRefus(null);
        },
      });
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
          <EditeurTexte
            valeur={seg.texte}
            placeholder={seg.ordre === 0 ? "Il était une fois…" : "…"}
            onChange={(texte) => remplacerSegment(seg.ordre, { ...seg, texte })}
            onLienChoisi={(nom, id, cible) => handleLienChoisi(seg.ordre, nom, id, cible)}
            sceneCouranteId={scene.id}
          />
          <div className="ligne-entre" style={{ marginTop: 8 }}>
            <button className="bouton" onClick={() => setPanneauOuvertPour(seg.ordre)}>
              👤 Entités ({seg.presences.length})
            </button>
            <button
              className="bouton"
              onClick={() =>
                ouvrirRoue({ entiteIds: seg.presences.filter((p) => p.role === "present").map((p) => p.entiteId) })
              }
            >
              ◎ Comparer
            </button>
          </div>
          <AvertissementsSegment scene={scene} segment={seg} />
          <ZoneConsequences
            sceneId={scene.id}
            segmentOrdre={seg.ordre}
            lieuId={seg.lieuId}
            date={seg.date}
            presences={seg.presences}
            onRefus={(r, forcer) => setRefus({ refus: r, forcer: () => { forcer(); setRefus(null); } })}
          />
          <ZoneConnaissances sceneId={scene.id} segmentOrdre={seg.ordre} date={seg.date} presences={seg.presences} />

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
          ⌖ Nouveau segment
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

      {refus && (
        <EcranRefus refus={refus.refus} onFermer={() => setRefus(null)} onForcer={refus.forcer} />
      )}
    </div>
  );
}

/** Ce que chaque personnage apprend dans ce segment : daté sur la date du segment, comme les
 * conséquences (états). Consultable ensuite sur la fiche, à "maintenant" ou à une date passée. */
function ZoneConnaissances({ sceneId, segmentOrdre, date, presences }: { sceneId: string; segmentOrdre: number; date?: DateJeu; presences: Presence[] }) {
  const [titulaireId, setTitulaireId] = useState("");
  const [sujet, setSujet] = useState("");

  const acquises = useLiveQuery(() => connaissancesDeSegment(sceneId, segmentOrdre), [sceneId, segmentOrdre]) ?? [];
  const entitesSegment = useLiveQuery(
    () => db.entites.bulkGet(presences.map((p) => p.entiteId)),
    [presences.map((p) => p.entiteId).join(",")],
  );
  const titulaires = entitesSegment?.filter((e): e is NonNullable<typeof e> => !!e) ?? [];

  async function ajouter() {
    if (!titulaireId || !sujet.trim() || !date) return;
    await ajouterConnaissance({ titulaireId, sujet: sujet.trim(), depuis: date, sceneId, segmentOrdre });
    setTitulaireId("");
    setSujet("");
  }

  if (titulaires.length === 0) return null;

  return (
    <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--bordure)" }}>
      <div className="texte-att" style={{ marginBottom: 8 }}>
        Connaissances acquises ici
      </div>

      {acquises.length > 0 && (
        <div className="liste-simple" style={{ marginBottom: 8 }}>
          {acquises.map((c) => {
            const titulaire = titulaires.find((t) => t.id === c.titulaireId);
            return (
              <div key={c.id} className="pastille" style={{ justifyContent: "space-between" }}>
                <span>
                  {titulaire?.nom ?? "?"} apprend : {c.sujet}
                </span>
                <button className="bouton-icone" style={{ width: 24, height: 24 }} onClick={() => supprimerConnaissance(c.id)}>
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <select
          aria-label="Qui apprend"
          className="champ"
          style={{ flex: 1, minWidth: 120 }}
          value={titulaireId}
          onChange={(e) => setTitulaireId(e.target.value)}
        >
          <option value="">Qui apprend…</option>
          {titulaires.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nom}
            </option>
          ))}
        </select>
        <input
          className="champ"
          style={{ flex: 2, minWidth: 160 }}
          placeholder="Quoi (ex : la mort de Rhaenor)"
          value={sujet}
          onChange={(e) => setSujet(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ajouter()}
        />
        <button className="bouton" onClick={ajouter} disabled={!titulaireId || !sujet.trim() || !date}>
          Ajouter
        </button>
      </div>
    </div>
  );
}
