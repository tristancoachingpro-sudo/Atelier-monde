import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, FileText, Pencil, Shuffle, RotateCcw, Archive, Trash2 } from "lucide-react";
import { db } from "@/db/db";
import { maintenant } from "@/lib/id";
import { archiverEntite, restaurerEntite, supprimerDefinitivement } from "@/lib/entites";
import type { Entite, TypeEntite } from "@/types/entites";
import { useTypesEntite } from "@/hooks/useTypesEntite";


interface Props {
  entite: Entite;
  onFermer: () => void;
  /** appelé après une suppression définitive, pour quitter la fiche si on y était */
  onSupprimee?: () => void;
}

export default function MenuEntite({ entite, onFermer, onSupprimee }: Props) {
  const { labelDe, ids: TOUS_TYPES } = useTypesEntite();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"menu" | "renommer" | "type" | "supprimer">("menu");
  const [nom, setNom] = useState(entite.nom);

  async function renommer() {
    const propre = nom.trim();
    if (!propre) return;
    await db.entites.update(entite.id, { nom: propre, modifieLe: maintenant() });
    onFermer();
  }

  async function changerType(t: TypeEntite) {
    await db.entites.update(entite.id, {
      type: t,
      niveau: t === "lieu" ? (entite.niveau ?? "lieu") : undefined,
      modifieLe: maintenant(),
    });
    onFermer();
  }

  async function supprimer() {
    await supprimerDefinitivement(entite.id);
    onFermer();
    onSupprimee?.();
  }

  return (
    <>
      <div className="tiroir-fond" onClick={onFermer} />
      <div className="feuille-basse">
        <div className="ligne-entre" style={{ marginBottom: 12 }}>
          <div>
            <div style={{ fontFamily: "var(--police-titre)", fontSize: "1.1rem" }}>{entite.nom}</div>
            <div className="texte-att">{labelDe(entite.type)}</div>
          </div>
          <button className="bouton-icone" onClick={onFermer} aria-label="Fermer">
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        {mode === "menu" && (
          <div className="liste-simple">
            <button
              className="bouton"
              onClick={() => {
                onFermer();
                navigate(`/fiche/${entite.id}`);
              }}
            >
              <FileText size={15} strokeWidth={1.75} />
              Ouvrir la fiche
            </button>
            <button className="bouton" onClick={() => setMode("renommer")}>
              <Pencil size={15} strokeWidth={1.75} />
              Renommer
            </button>
            <button className="bouton" onClick={() => setMode("type")}>
              <Shuffle size={15} strokeWidth={1.75} />
              Changer de type
            </button>
            {entite.archive ? (
              <button
                className="bouton"
                onClick={async () => {
                  await restaurerEntite(entite.id);
                  onFermer();
                }}
              >
                <RotateCcw size={15} strokeWidth={1.75} />
                Restaurer
              </button>
            ) : (
              <button
                className="bouton"
                onClick={async () => {
                  await archiverEntite(entite.id);
                  onFermer();
                }}
              >
                <Archive size={15} strokeWidth={1.75} />
                Archiver
              </button>
            )}
            <button className="bouton" style={{ color: "var(--rouge)" }} onClick={() => setMode("supprimer")}>
              <Trash2 size={15} strokeWidth={1.75} />
              Supprimer définitivement
            </button>
          </div>
        )}

        {mode === "renommer" && (
          <div>
            <input
              className="champ"
              autoFocus
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && renommer()}
              style={{ marginBottom: 12 }}
            />
            <div className="ligne-entre">
              <button className="bouton" onClick={() => setMode("menu")}>
                Retour
              </button>
              <button className="bouton bouton-accent" onClick={renommer} disabled={!nom.trim()}>
                Enregistrer
              </button>
            </div>
          </div>
        )}

        {mode === "type" && (
          <div>
            <div className="texte-att" style={{ marginBottom: 8 }}>
              La fiche affichera alors les sections et les stats de ce nouveau type. Le texte déjà écrit
              est conservé.
            </div>
            <div className="grille-2" style={{ marginBottom: 12 }}>
              {TOUS_TYPES.map((t) => (
                <button
                  key={t}
                  className="bouton"
                  style={t === entite.type ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                  onClick={() => changerType(t)}
                >
                  {labelDe(t)}
                </button>
              ))}
            </div>
            <button className="bouton" onClick={() => setMode("menu")}>
              Retour
            </button>
          </div>
        )}

        {mode === "supprimer" && (
          <div>
            <div style={{ marginBottom: 12 }}>
              Supprimer <strong>{entite.nom}</strong> définitivement ? Cette action est irréversible.
              Les scènes déjà écrites ne sont pas effacées, mais leurs liens vers cette entité seront
              orphelins.
            </div>
            <div className="ligne-entre">
              <button className="bouton" onClick={() => setMode("menu")}>
                Annuler
              </button>
              <button
                className="bouton"
                style={{ background: "var(--rouge)", color: "#fff", borderColor: "var(--rouge)" }}
                onClick={supprimer}
              >
                Supprimer définitivement
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
