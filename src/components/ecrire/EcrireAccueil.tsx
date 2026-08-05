import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Feather, PenLine, X } from "lucide-react";
import { db } from "@/db/db";
import { estBrouillon } from "@/types/scenes";
import { estSceneVierge, nettoyerBrouillonsVides, archiverScene } from "@/lib/scenes";
import Bibliotheque from "@/components/textes/Bibliotheque";

type Onglet = "scenes" | "textes";

export default function EcrireAccueil() {
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState<Onglet>("scenes");
  const [nettoyage, setNettoyage] = useState<string | null>(null);
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive && a.statut === "en cours").toArray(), []) ?? [];

  const nonVierges = scenes.filter((s) => !estSceneVierge(s));
  const derniereScene = [...nonVierges].sort((a, b) => b.modifieLe.localeCompare(a.modifieLe))[0];
  const brouillons = scenes.filter(estBrouillon).sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));
  const nbVierges = brouillons.filter(estSceneVierge).length;

  async function nettoyer() {
    const n = await nettoyerBrouillonsVides();
    setNettoyage(n > 0 ? `${n} scène(s) vide(s) supprimée(s).` : "Rien à nettoyer.");
  }

  function retirerLigne(id: string, vierge: boolean) {
    if (vierge) {
      db.scenes.delete(id);
      return;
    }
    if (confirm("Cette scène contient du texte. L'archiver plutôt que la supprimer ?")) {
      archiverScene(id);
    }
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1" style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Feather size={26} strokeWidth={1.6} />
        Écrire
      </h1>

      <div className="segmente">
        <button
          className="bouton"
          style={onglet === "scenes" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          onClick={() => setOnglet("scenes")}
        >
          Scènes
        </button>
        <button
          className="bouton"
          style={onglet === "textes" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          onClick={() => setOnglet("textes")}
        >
          Textes
        </button>
      </div>

      {onglet === "textes" ? (
        <Bibliotheque masquerEntete />
      ) : (
        <>
          {derniereScene ? (
            <div className="carte-ui" style={{ marginBottom: 20, cursor: "pointer" }} onClick={() => navigate(`/ecrire/${derniereScene.id}`)}>
              <div className="texte-att">Reprendre</div>
              <div style={{ fontFamily: "var(--police-titre)", fontSize: "1.2rem" }}>{derniereScene.titre}</div>
            </div>
          ) : (
            <div className="carte-ui" style={{ marginBottom: 20, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }} onClick={() => navigate("/ecrire/nouvelle")}>
              <PenLine size={18} />
              Page blanche. Commence à écrire.
            </div>
          )}

          <button className="bouton bouton-accent" style={{ marginBottom: 20 }} onClick={() => navigate("/ecrire/nouvelle")}>
            <PenLine size={16} />
            Nouvelle scène
          </button>

          {brouillons.length > 0 && (
            <>
              <div className="ligne-entre">
                <div className="titre-h2" style={{ margin: 0 }}>
                  Brouillons
                </div>
                {nbVierges > 0 && (
                  <button className="bouton" style={{ fontSize: "0.8rem" }} onClick={nettoyer}>
                    Nettoyer {nbVierges} vide(s)
                  </button>
                )}
              </div>
              {nettoyage && <div className="texte-att" style={{ marginBottom: 8 }}>{nettoyage}</div>}
              <div className="liste-simple" style={{ marginBottom: 20, marginTop: 8 }}>
                {brouillons.map((s) => {
                  const vierge = estSceneVierge(s);
                  return (
                    <div key={s.id} className="carte-ui ligne-entre">
                      <span style={{ cursor: "pointer", flex: 1 }} onClick={() => navigate(`/ecrire/${s.id}`)}>
                        {s.titre || "Sans titre"}
                        {vierge && <span className="texte-att"> · vide</span>}
                      </span>
                      <button className="bouton-icone" onClick={() => retirerLigne(s.id, vierge)} aria-label="Retirer">
                        <X size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {arcs.length > 0 && (
            <>
              <div className="ligne-entre">
                <div className="titre-h2" style={{ margin: 0 }}>
                  Arcs en cours
                </div>
                <button className="bouton" style={{ fontSize: "0.8rem" }} onClick={() => navigate("/arcs")}>
                  Gérer les arcs
                </button>
              </div>
              <div className="liste-simple">
                {arcs.map((a) => (
                  <div key={a.id} className="carte-ui" style={{ cursor: "pointer" }} onClick={() => navigate("/arcs")}>
                    {a.titre}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
