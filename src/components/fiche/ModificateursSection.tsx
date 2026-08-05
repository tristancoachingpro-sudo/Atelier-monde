import { useLiveQuery } from "dexie-react-hooks";
import { X, Plus } from "lucide-react";
import { db } from "@/db/db";
import { maintenant } from "@/lib/id";
import type { Entite, ModificateurStat } from "@/types/entites";
import { apercuModificateur } from "@/lib/modificateurs";

/** Édition de Entite.modificateurs : lu par lib/modificateurs.ts pour faire varier les stats du
 * porteur, mais jusqu'ici jamais saisissable. Visible pour tout type, pas seulement les objets —
 * rien n'empêche un pouvoir ou un axiome de modifier une stat. */
export default function ModificateursSection({ entite }: { entite: Entite }) {
  const stats = useLiveQuery(() => db.statDefinitions.filter((d) => !d.archive).toArray(), []) ?? [];
  const statsById = new Map(stats.map((s) => [s.id, s]));
  const modificateurs = entite.modificateurs ?? [];

  async function enregistrer(nouveaux: ModificateurStat[]) {
    await db.entites.update(entite.id, { modificateurs: nouveaux, modifieLe: maintenant() });
  }

  function ajouter() {
    if (stats.length === 0) return;
    enregistrer([...modificateurs, { statId: stats[0].id, deltaPaliers: 1 }]);
  }

  function modifier(i: number, patch: Partial<ModificateurStat>) {
    enregistrer(modificateurs.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
  }

  function supprimer(i: number) {
    enregistrer(modificateurs.filter((_, idx) => idx !== i));
  }

  if (stats.length === 0 && modificateurs.length === 0) return null;

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="ligne-entre">
        <div className="titre-h2" style={{ margin: 0 }}>
          Modificateurs de stats
        </div>
        <button className="bouton" onClick={ajouter} disabled={stats.length === 0}>
          <Plus size={14} strokeWidth={1.75} />
          Modificateur
        </button>
      </div>

      <div className="liste-simple" style={{ marginTop: modificateurs.length > 0 ? 8 : 0 }}>
        {modificateurs.map((m, i) => {
          const def = statsById.get(m.statId);
          const apercu = def ? apercuModificateur(def, m.deltaPaliers) : undefined;
          return (
            <div key={i}>
              <div className="ligne-entre" style={{ gap: 6 }}>
                <select
                  className="champ"
                  value={m.statId}
                  onChange={(e) => modifier(i, { statId: e.target.value })}
                  style={{ flex: 1 }}
                >
                  {stats.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nom}
                    </option>
                  ))}
                </select>
                <input
                  className="champ"
                  type="number"
                  value={m.deltaPaliers}
                  onChange={(e) => modifier(i, { deltaPaliers: Number(e.target.value) })}
                  style={{ width: 70 }}
                />
                <button className="bouton-icone" onClick={() => supprimer(i)} aria-label="Retirer">
                  <X size={14} strokeWidth={1.75} />
                </button>
              </div>
              {apercu && def && (
                <div className="texte-att">
                  {def.nom} : {m.deltaPaliers >= 0 ? "+" : ""}
                  {m.deltaPaliers} palier{Math.abs(m.deltaPaliers) > 1 ? "s" : ""} → {apercu}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
