import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X } from "lucide-react";
import { db } from "@/db/db";
import { estBrouillon } from "@/types/scenes";

interface Props {
  onChoisir: (sceneId: string, titre: string) => void;
  onAnnuler: () => void;
  dejaUtilisees: string[];
}

export default function SelecteurScene({ onChoisir, onAnnuler, dejaUtilisees }: Props) {
  const [q, setQ] = useState("");
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const arcs = useLiveQuery(() => db.arcs.toArray(), []) ?? [];

  const ql = q.trim().toLowerCase();
  const visibles = scenes
    .filter((s) => !ql || s.titre.toLowerCase().includes(ql))
    .sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));

  return (
    <>
      <div className="tiroir-fond" onClick={onAnnuler} />
      <div className="feuille-basse">
        <div className="ligne-entre" style={{ marginBottom: 12 }}>
          <div style={{ fontFamily: "var(--police-titre)", fontSize: "1.1rem" }}>Insérer une scène</div>
          <button className="bouton-icone" onClick={onAnnuler} aria-label="Fermer">
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <input
          className="champ"
          autoFocus
          placeholder="Chercher une scène…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ marginBottom: 12 }}
        />

        <div className="liste-simple">
          {visibles.length === 0 && <div className="texte-att">Aucune scène écrite pour l'instant.</div>}
          {visibles.map((s) => {
            const arc = s.arcId ? arcs.find((a) => a.id === s.arcId) : undefined;
            const deja = dejaUtilisees.includes(s.id);
            return (
              <div
                key={s.id}
                className="carte-ui"
                style={{ cursor: deja ? "default" : "pointer", opacity: deja ? 0.5 : 1 }}
                onClick={() => !deja && onChoisir(s.id, s.titre || "Scène sans titre")}
              >
                <div className="ligne-entre">
                  <span>{s.titre || "Scène sans titre"}</span>
                  {deja && <span className="texte-att">déjà insérée</span>}
                </div>
                <div className="texte-att">
                  {estBrouillon(s) ? "brouillon" : `${s.segments.length} segment(s)`}
                  {arc && ` · ${arc.titre}`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
