import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronUp, ChevronDown, Pencil, Archive } from "lucide-react";
import { db } from "@/db/db";
import { maintenant } from "@/lib/id";
import type { Arc, Scene } from "@/types/scenes";
import { motsDeScene } from "@/types/scenes";

/** scenesOrdonnees n'a jamais été alimenté (§3.5) : on complète à la volée avec les scènes de
 * l'arc qui n'y figurent pas encore, dans leur ordre de création, sans jamais perdre l'ordre déjà
 * choisi par l'utilisateur pour celles qui y sont. */
function scenesEffectivesOrdonnees(arc: Arc, scenesDeLArc: Scene[]): string[] {
  const existantes = new Set(scenesDeLArc.map((s) => s.id));
  const dansOrdre = arc.scenesOrdonnees.filter((id) => existantes.has(id));
  const dejaVues = new Set(dansOrdre);
  const manquantes = [...scenesDeLArc]
    .filter((s) => !dejaVues.has(s.id))
    .sort((a, b) => a.creeLe.localeCompare(b.creeLe))
    .map((s) => s.id);
  return [...dansOrdre, ...manquantes];
}

function LigneArc({ arc }: { arc: Arc }) {
  const navigate = useNavigate();
  const [edition, setEdition] = useState(false);
  const [titre, setTitre] = useState(arc.titre);
  const [description, setDescription] = useState(arc.description ?? "");
  const scenes = useLiveQuery(() => db.scenes.filter((s) => s.arcId === arc.id && !s.archive).toArray(), [arc.id]) ?? [];

  const ordre = scenesEffectivesOrdonnees(arc, scenes);
  const scenesParId = new Map(scenes.map((s) => [s.id, s]));
  const nbMots = scenes.reduce((acc, s) => acc + motsDeScene(s), 0);

  async function enregistrerOrdre(nouvelOrdre: string[]) {
    await db.arcs.update(arc.id, { scenesOrdonnees: nouvelOrdre, modifieLe: maintenant() });
  }

  function deplacer(idx: number, sens: -1 | 1) {
    const cible = idx + sens;
    if (cible < 0 || cible >= ordre.length) return;
    const copie = [...ordre];
    [copie[idx], copie[cible]] = [copie[cible], copie[idx]];
    enregistrerOrdre(copie);
  }

  async function sauvegarder() {
    const propre = titre.trim();
    if (!propre) return;
    await db.arcs.update(arc.id, { titre: propre, description: description.trim() || undefined, modifieLe: maintenant() });
    setEdition(false);
  }

  async function basculerStatut() {
    await db.arcs.update(arc.id, { statut: arc.statut === "en cours" ? "clos" : "en cours", modifieLe: maintenant() });
  }

  async function archiverCetArc() {
    if (!confirm(`Archiver l'arc « ${arc.titre} » ? Les scènes qu'il contient ne sont pas affectées.`)) return;
    await db.arcs.update(arc.id, { archive: true, modifieLe: maintenant() });
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 12 }}>
      {edition ? (
        <div>
          <input className="champ" autoFocus value={titre} onChange={(e) => setTitre(e.target.value)} style={{ marginBottom: 8 }} />
          <textarea
            className="champ"
            rows={2}
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ marginBottom: 8 }}
          />
          <div className="ligne-entre">
            <button className="bouton" onClick={() => setEdition(false)}>
              Annuler
            </button>
            <button className="bouton bouton-accent" onClick={sauvegarder} disabled={!titre.trim()}>
              Enregistrer
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="ligne-entre">
            <div style={{ fontFamily: "var(--police-titre)", fontSize: "1.1rem" }}>{arc.titre}</div>
            <button className="bouton-icone" onClick={() => setEdition(true)} aria-label="Renommer / décrire">
              <Pencil size={14} strokeWidth={1.75} />
            </button>
          </div>
          {arc.description && (
            <div className="texte-att" style={{ marginTop: 4 }}>
              {arc.description}
            </div>
          )}
          <div className="texte-att" style={{ marginTop: 4 }}>
            {scenes.length} scène{scenes.length > 1 ? "s" : ""} · {nbMots} mot{nbMots > 1 ? "s" : ""}
          </div>

          <div className="liste-simple" style={{ marginTop: 8 }}>
            {ordre.map((id, i) => {
              const s = scenesParId.get(id);
              if (!s) return null;
              return (
                <div key={id} className="ligne-entre" style={{ gap: 6 }}>
                  <span style={{ cursor: "pointer", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} onClick={() => navigate(`/ecrire/${id}`)}>
                    {s.titre || "Sans titre"}
                  </span>
                  <button className="bouton-icone" onClick={() => deplacer(i, -1)} disabled={i === 0} aria-label="Monter">
                    <ChevronUp size={14} strokeWidth={1.75} />
                  </button>
                  <button className="bouton-icone" onClick={() => deplacer(i, 1)} disabled={i === ordre.length - 1} aria-label="Descendre">
                    <ChevronDown size={14} strokeWidth={1.75} />
                  </button>
                </div>
              );
            })}
            {ordre.length === 0 && <div className="texte-att">Aucune scène dans cet arc.</div>}
          </div>

          <div className="ligne-entre" style={{ marginTop: 10 }}>
            <button className="bouton" onClick={basculerStatut}>
              {arc.statut === "en cours" ? "Marquer comme clos" : "Rouvrir"}
            </button>
            <button className="bouton" onClick={archiverCetArc} aria-label="Archiver">
              <Archive size={14} strokeWidth={1.75} />
              Archiver
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Un arc se crée aujourd'hui depuis Ecrire.tsx, mais n'a ensuite aucun point d'entrée : cet
 * écran comble le manque (renommer, décrire, clore, réordonner ses scènes). */
export default function Arcs() {
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive).toArray(), []) ?? [];
  const enCours = [...arcs].filter((a) => a.statut === "en cours").sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));
  const clos = [...arcs].filter((a) => a.statut === "clos").sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Arcs</h1>
      <div className="texte-att" style={{ marginBottom: 16 }}>
        Un arc se crée en écrivant une scène. Ici : le renommer, le décrire, réordonner ses scènes, et
        le clore.
      </div>

      <div className="titre-h2">En cours</div>
      {enCours.length === 0 && (
        <div className="texte-att" style={{ marginBottom: 16 }}>
          Aucun arc en cours.
        </div>
      )}
      {enCours.map((a) => (
        <LigneArc key={a.id} arc={a} />
      ))}

      <div className="titre-h2" style={{ marginTop: 16 }}>
        Clos
      </div>
      {clos.length === 0 && <div className="texte-att">Aucun arc clos.</div>}
      {clos.map((a) => (
        <LigneArc key={a.id} arc={a} />
      ))}
    </div>
  );
}
