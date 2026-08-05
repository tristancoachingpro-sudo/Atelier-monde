import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate } from "react-router-dom";
import { db } from "@/db/db";
import type { Entite } from "@/types/entites";
import type { EtatApplique } from "@/types/etats";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import { etatsDirectsActifs } from "@/lib/etats";
import { referenceMaintenant } from "@/lib/dateRef";
import { formaterDate } from "@/lib/calendrier";
import SelecteurDateJeu from "@/components/temps/SelecteurDateJeu";

/** Liste tous les états appliqués à cette entité, actifs et passés (grisés), avec les actions qui
 * manquaient : mettre fin, modifier la note et la date de fin, supprimer. EtatActuelSection
 * continue de ne montrer que les actifs — cette section-ci est la gestion complète. */
export default function EtatsAppliquesSection({ entite }: { entite: Entite }) {
  const navigate = useNavigate();
  const appliques = useLiveQuery(() => db.etatAppliques.where("cibleId").equals(entite.id).toArray(), [entite.id]) ?? [];
  const defs = useLiveQuery(() => db.etatDefinitions.toArray(), []) ?? [];
  const scenes = useLiveQuery(() => db.scenes.toArray(), []) ?? [];
  const [actifsIds, setActifsIds] = useState<Set<string>>(new Set());
  const [editionId, setEditionId] = useState<string | null>(null);
  const [noteEdit, setNoteEdit] = useState("");
  const [dateFinEdit, setDateFinEdit] = useState<DateJeu | undefined>(undefined);

  const nbAppliques = appliques.length;
  useEffect(() => {
    (async () => {
      const ref = await referenceMaintenant();
      if (!ref) {
        setActifsIds(new Set());
        return;
      }
      const actifs = await etatsDirectsActifs(entite.id, ref);
      setActifsIds(new Set(actifs.map((a) => a.applique.id)));
    })();
  }, [entite.id, nbAppliques]);

  if (appliques.length === 0) return null;

  const defsById = new Map(defs.map((d) => [d.id, d]));
  const scenesById = new Map(scenes.map((s) => [s.id, s]));
  const triees = [...appliques].sort((a, b) => comparerDates(b.dateDebut, a.dateDebut));

  async function mettreFinMaintenant(a: EtatApplique) {
    const ref = await referenceMaintenant();
    await db.etatAppliques.update(a.id, { dateFin: ref ?? a.dateDebut });
  }

  async function supprimer(id: string) {
    if (!confirm("Supprimer cet état appliqué ? Cette action est irréversible.")) return;
    await db.etatAppliques.delete(id);
  }

  function ouvrirEdition(a: EtatApplique) {
    setEditionId(a.id);
    setNoteEdit(a.note ?? "");
    setDateFinEdit(a.dateFin);
  }

  async function enregistrerEdition(id: string) {
    await db.etatAppliques.update(id, { note: noteEdit.trim() || undefined, dateFin: dateFinEdit });
    setEditionId(null);
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="titre-h2">États appliqués</div>
      <div className="liste-simple">
        {triees.map((a) => {
          const def = defsById.get(a.etatDefId);
          const scene = scenesById.get(a.sceneId);
          const actif = actifsIds.has(a.id);
          return (
            <div key={a.id} className="carte-ui" style={{ opacity: actif ? 1 : 0.55 }}>
              <div className="ligne-entre">
                <span>
                  {def?.symbole} {def?.nom ?? "État supprimé"}
                </span>
                <span className="texte-att">{actif ? "actif" : "passé"}</span>
              </div>
              <div className="texte-att">
                depuis {formaterDate(undefined, a.dateDebut)}
                {a.dateFin ? ` jusqu'à ${formaterDate(undefined, a.dateFin)}` : ""}
              </div>
              {a.note && <div style={{ marginTop: 4 }}>{a.note}</div>}
              {scene && (
                <div
                  className="texte-att"
                  style={{ cursor: "pointer", marginTop: 4 }}
                  onClick={() => navigate(`/ecrire/${a.sceneId}`)}
                >
                  Scène : {scene.titre || "Scène sans titre"}
                </div>
              )}

              {editionId === a.id ? (
                <div style={{ marginTop: 8 }}>
                  <textarea
                    className="champ"
                    rows={2}
                    placeholder="Note"
                    value={noteEdit}
                    onChange={(e) => setNoteEdit(e.target.value)}
                    style={{ marginBottom: 8 }}
                  />
                  <SelecteurDateJeu valeur={dateFinEdit} onChange={setDateFinEdit} label="Fin" />
                  <div className="ligne-entre" style={{ marginTop: 8 }}>
                    <button className="bouton" onClick={() => setEditionId(null)}>
                      Annuler
                    </button>
                    <button className="bouton bouton-accent" onClick={() => enregistrerEdition(a.id)}>
                      Enregistrer
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                  {actif && !a.dateFin && (
                    <button className="bouton" onClick={() => mettreFinMaintenant(a)}>
                      Mettre fin maintenant
                    </button>
                  )}
                  <button className="bouton" onClick={() => ouvrirEdition(a)}>
                    Modifier
                  </button>
                  <button className="bouton" style={{ color: "var(--rouge)" }} onClick={() => supprimer(a.id)}>
                    Supprimer
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
