import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X } from "lucide-react";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";

export default function ModelesRoueParam() {
  const modeles = useLiveQuery(() => db.modelesRoue.toArray(), []) ?? [];
  const statDefs = useLiveQuery(() => db.statDefinitions.filter((s) => !s.archive).toArray(), []) ?? [];
  const [nom, setNom] = useState("");
  const [statIds, setStatIds] = useState<string[]>([]);

  async function creer() {
    if (!nom.trim() || statIds.length === 0) return;
    await db.modelesRoue.add({ id: genId(), nom: nom.trim(), statIds, creeLe: maintenant() });
    setNom("");
    setStatIds([]);
  }

  async function supprimer(id: string) {
    await db.modelesRoue.delete(id);
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Modèles de roues</h1>
      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <input className="champ" placeholder="Nom (ex: Combat)" value={nom} onChange={(e) => setNom(e.target.value)} style={{ marginBottom: 8 }} />
        <div className="texte-att" style={{ marginBottom: 4 }}>
          Stat(s) comparée(s)
        </div>
        <div className="grille-2" style={{ marginBottom: 8 }}>
          {statDefs.map((s) => (
            <button
              key={s.id}
              className="bouton"
              style={statIds.includes(s.id) ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
              onClick={() => setStatIds((prev) => (prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]))}
            >
              {s.nom}
            </button>
          ))}
        </div>
        <button className="bouton bouton-accent" onClick={creer}>
          Créer le modèle
        </button>
      </div>

      <div className="liste-simple">
        {modeles.map((m) => (
          <div key={m.id} className="carte-ui ligne-entre">
            <span>{m.nom}</span>
            <button className="bouton-icone" onClick={() => supprimer(m.id)} aria-label="Supprimer">
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
