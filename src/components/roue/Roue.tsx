import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X } from "lucide-react";
import { db } from "@/db/db";
import { useRoue } from "@/state/RoueContext";
import type { PartRoue } from "@/types/roue";
import { sommeMicro, ECHELLE_MICRO, tirer } from "@/types/roue";
import { genId, maintenant } from "@/lib/id";
import { calculerAnglesAffichage, angleVersPart } from "@/lib/roueLayout";
import { calculerPoidsComparaison } from "@/lib/roueComparaison";
import RoueSVG from "./RoueSVG";
import EditionPoids from "./EditionPoids";

type Mode = "libre" | "comparaison";

export default function Roue() {
  const { fermerRoue, options } = useRoue();
  const [mode, setMode] = useState<Mode>(options?.entiteIds && options.entiteIds.length >= 2 ? "comparaison" : "libre");
  const [parts, setParts] = useState<PartRoue[]>([]);
  const [entiteIds, setEntiteIds] = useState<string[]>(options?.entiteIds ?? []);
  const [statId, setStatId] = useState<string>(options?.statId ?? "");
  const [rotation, setRotation] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const [libelleAffiche, setLibelleAffiche] = useState<string | null>(null);
  const [nomRoue, setNomRoue] = useState("");
  const animRef = useRef<number | null>(null);

  const toutesEntites = useLiveQuery(() => db.entites.filter((e) => !e.archive && e.type !== "lieu").toArray(), []) ?? [];
  const statDefs = useLiveQuery(() => db.statDefinitions.filter((d) => !d.archive && d.quantifiee).toArray(), []) ?? [];
  const modeles = useLiveQuery(() => db.modelesRoue.toArray(), []) ?? [];
  const rouesNommees = useLiveQuery(() => db.rouesNommees.toArray(), []) ?? [];

  useEffect(() => {
    if (mode === "comparaison" && entiteIds.length >= 2 && statId) {
      calculerPoidsComparaison(entiteIds, statId).then(setParts);
    }
  }, [mode, entiteIds, statId]);

  const total = sommeMicro(parts);
  const peutLancer = total === ECHELLE_MICRO && parts.length >= 2 && !enCours;
  const affichages = calculerAnglesAffichage(parts);

  function toggleEntite(id: string) {
    setEntiteIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function lancer() {
    if (!peutLancer) return;
    const gagnant = tirer(parts);
    const cible = affichages.find((a) => a.part.id === gagnant.id);
    if (!cible) return;
    const milieu = (cible.angleDebut + cible.angleFin) / 2;

    const tours = 4 + Math.floor(Math.random() * 2);
    const depart = rotation;
    const arrivee = depart + tours * 360 + ((360 - milieu - (depart % 360)) % 360);
    const duree = 3000;
    const debutTs = performance.now();
    setEnCours(true);
    setLibelleAffiche(null);

    function frame(now: number) {
      const t = Math.min(1, (now - debutTs) / duree);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = depart + (arrivee - depart) * eased;
      setRotation(val);
      const angleCourant = ((-val % 360) + 360) % 360;
      const pa = angleVersPart(affichages, angleCourant);
      if (pa) setLibelleAffiche(pa.part.libelle);
      if (t < 1) {
        animRef.current = requestAnimationFrame(frame);
      } else {
        setEnCours(false);
        setLibelleAffiche(gagnant.libelle);
      }
    }
    animRef.current = requestAnimationFrame(frame);
  }

  useEffect(() => () => { if (animRef.current) cancelAnimationFrame(animRef.current); }, []);

  async function appliquerModele(modeleId: string) {
    const m = modeles.find((mm) => mm.id === modeleId);
    if (m && m.statIds[0]) setStatId(m.statIds[0]);
  }

  async function chargerRoueNommee(id: string) {
    const r = rouesNommees.find((rr) => rr.id === id);
    if (!r) return;
    setMode("libre");
    setParts(r.parts.map((p) => ({ id: genId(), libelle: p.libelle, poidsMicro: BigInt(p.poidsMicro) })));
  }

  async function sauvegarderRoue() {
    if (!nomRoue.trim()) return;
    await db.rouesNommees.add({
      id: genId(),
      nom: nomRoue.trim(),
      parts: parts.map((p) => ({ libelle: p.libelle, poidsMicro: p.poidsMicro.toString() })),
      creeLe: maintenant(),
    });
    setNomRoue("");
  }

  return (
    <div className="overlay-plein">
      <div className="conteneur">
        <div className="ligne-entre" style={{ marginBottom: 12 }}>
          <h1 className="titre-h1">La roue</h1>
          <button className="bouton-icone" onClick={fermerRoue} aria-label="Fermer">
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button className="bouton" style={mode === "libre" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined} onClick={() => setMode("libre")}>
            Libre
          </button>
          <button
            className="bouton"
            style={mode === "comparaison" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => setMode("comparaison")}
          >
            Comparaison
          </button>
        </div>

        {mode === "comparaison" && (
          <div className="carte-ui" style={{ marginBottom: 16 }}>
            <div className="texte-att" style={{ marginBottom: 6 }}>
              Entités (2 ou plus)
            </div>
            <div className="grille-2 scroll-x" style={{ maxHeight: 140, overflowY: "auto", marginBottom: 10 }}>
              {toutesEntites.map((e) => (
                <button
                  key={e.id}
                  className="bouton"
                  style={entiteIds.includes(e.id) ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
                  onClick={() => toggleEntite(e.id)}
                >
                  {e.nom}
                </button>
              ))}
            </div>
            <select className="champ" value={statId} onChange={(e) => setStatId(e.target.value)} style={{ marginBottom: 8 }}>
              <option value="">Stat à comparer…</option>
              {statDefs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nom}
                </option>
              ))}
            </select>
            {modeles.length > 0 && (
              <select className="champ" onChange={(e) => appliquerModele(e.target.value)} defaultValue="">
                <option value="" disabled>
                  Charger un modèle…
                </option>
                {modeles.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nom}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "center", position: "relative", marginBottom: 16 }}>
          <div style={{ transform: `rotate(${rotation}deg)`, transition: "none" }}>
            <RoueSVG parts={parts} />
          </div>
          <div
            className="roue-pointeur"
            style={{
              position: "absolute",
              top: -10,
              left: "50%",
              transform: "translateX(-50%)",
            }}
          />
        </div>

        <div style={{ textAlign: "center", minHeight: 32, fontFamily: "var(--police-titre)", fontSize: "1.3rem", marginBottom: 16 }}>
          {libelleAffiche ?? " "}
        </div>

        <div className="ligne-entre" style={{ marginBottom: 20 }}>
          <button className="bouton bouton-accent" disabled={!peutLancer} onClick={lancer} style={{ flex: 1 }}>
            Lancer
          </button>
        </div>

        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div className="titre-h2">Probabilités</div>
          <EditionPoids parts={parts} onChange={setParts} />
        </div>

        {rouesNommees.length > 0 && (
          <div className="carte-ui" style={{ marginBottom: 16 }}>
            <div className="titre-h2">Roues enregistrées</div>
            <div className="liste-simple">
              {rouesNommees.map((r) => (
                <button key={r.id} className="bouton" onClick={() => chargerRoueNommee(r.id)}>
                  {r.nom}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="carte-ui">
          <div style={{ display: "flex", gap: 8 }}>
            <input className="champ" placeholder="Nom pour garder cette roue" value={nomRoue} onChange={(e) => setNomRoue(e.target.value)} />
            <button className="bouton" onClick={sauvegarderRoue} disabled={!nomRoue.trim() || parts.length === 0}>
              Garder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
