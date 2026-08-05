import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { X, BookOpen, Pencil, Tag, Paperclip, RotateCcw, Archive, Trash2 } from "lucide-react";
import { db } from "@/db/db";
import { maintenant } from "@/lib/id";
import { archiverTexte, restaurerTexte, supprimerTexteDefinitivement } from "@/lib/textes";
import { CATEGORIES_SUGGEREES, motsDuTexte, type Texte } from "@/types/textes";
import type { Entite } from "@/types/entites";

interface Props {
  texte: Texte;
  onFermer: () => void;
  onSupprime?: () => void;
}

export default function MenuTexte({ texte, onFermer, onSupprime }: Props) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"menu" | "renommer" | "categorie" | "supprimer">("menu");
  const [titre, setTitre] = useState(texte.titre);
  const [categorie, setCategorie] = useState(texte.categorie);

  const entiteId = texte.entiteId;
  const entite = useLiveQuery<Entite | undefined>(
    () => (entiteId ? db.entites.get(entiteId) : Promise.resolve<Entite | undefined>(undefined)),
    [entiteId],
  );

  async function renommer() {
    const propre = titre.trim();
    if (!propre) return;
    await db.textes.update(texte.id, { titre: propre, modifieLe: maintenant() });
    onFermer();
  }

  async function changerCategorie() {
    await db.textes.update(texte.id, { categorie: categorie.trim() || "Histoire", modifieLe: maintenant() });
    onFermer();
  }

  async function detacher() {
    await db.textes.update(texte.id, { entiteId: undefined, modifieLe: maintenant() });
    onFermer();
  }

  async function supprimer() {
    await supprimerTexteDefinitivement(texte.id);
    onFermer();
    onSupprime?.();
  }

  return (
    <>
      <div className="tiroir-fond" onClick={onFermer} />
      <div className="feuille-basse">
        <div className="ligne-entre" style={{ marginBottom: 12 }}>
          <div>
            <div style={{ fontFamily: "var(--police-titre)", fontSize: "1.1rem" }}>{texte.titre}</div>
            <div className="texte-att">
              {texte.categorie} · {texte.chapitres.length} chapitre(s) · {motsDuTexte(texte)} mots
            </div>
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
                navigate(`/texte/${texte.id}`);
              }}
            >
              <BookOpen size={15} strokeWidth={1.75} />
              Ouvrir
            </button>
            <button className="bouton" onClick={() => setMode("renommer")}>
              <Pencil size={15} strokeWidth={1.75} />
              Renommer
            </button>
            <button className="bouton" onClick={() => setMode("categorie")}>
              <Tag size={15} strokeWidth={1.75} />
              Changer de catégorie
            </button>
            {entite && (
              <button className="bouton" onClick={detacher}>
                <Paperclip size={15} strokeWidth={1.75} />
                Détacher de « {entite.nom} »
              </button>
            )}
            {texte.archive ? (
              <button
                className="bouton"
                onClick={async () => {
                  await restaurerTexte(texte.id);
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
                  await archiverTexte(texte.id);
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
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && renommer()}
              style={{ marginBottom: 12 }}
            />
            <div className="ligne-entre">
              <button className="bouton" onClick={() => setMode("menu")}>
                Retour
              </button>
              <button className="bouton bouton-accent" onClick={renommer} disabled={!titre.trim()}>
                Enregistrer
              </button>
            </div>
          </div>
        )}

        {mode === "categorie" && (
          <div>
            <input
              className="champ"
              list="categories-menu-texte"
              autoFocus
              value={categorie}
              onChange={(e) => setCategorie(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && changerCategorie()}
              style={{ marginBottom: 12 }}
            />
            <datalist id="categories-menu-texte">
              {CATEGORIES_SUGGEREES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <div className="ligne-entre">
              <button className="bouton" onClick={() => setMode("menu")}>
                Retour
              </button>
              <button className="bouton bouton-accent" onClick={changerCategorie}>
                Enregistrer
              </button>
            </div>
          </div>
        )}

        {mode === "supprimer" && (
          <div>
            <div style={{ marginBottom: 12 }}>
              Supprimer <strong>{texte.titre}</strong> définitivement, avec ses{" "}
              {texte.chapitres.length} chapitre(s) ? Cette action est irréversible. Les scènes et les
              entités auxquelles il renvoie ne sont pas touchées.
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
