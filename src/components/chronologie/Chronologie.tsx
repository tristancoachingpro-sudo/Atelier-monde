import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { estBrouillon } from "@/types/scenes";
import { maintenantHorloge, formaterDate } from "@/lib/calendrier";
import SelecteurEntite from "@/components/entite/SelecteurEntite";

interface EvenementFrise {
  sceneId: string;
  titre: string;
  segmentOrdre: number;
  jourAbsolu: number;
  personnages: string[];
  lieuId: string;
}

function jourAbsolu(an: number, jour: number, heure: number | undefined, joursParAn: number) {
  return an * joursParAn + jour + (heure ?? 0) / 24;
}

export default function Chronologie() {
  const navigate = useNavigate();
  const racines = useLiveQuery(() => db.entites.filter((e) => e.type === "lieu" && !e.parentId && !e.archive).toArray(), []) ?? [];
  const [planeteId, setPlaneteId] = useState<string>("");
  const [zoom, setZoom] = useState(1);
  const [filtrePersonnage, setFiltrePersonnage] = useState("");
  const [filtrePersonnageOuvert, setFiltrePersonnageOuvert] = useState(false);
  const [filtreArc, setFiltreArc] = useState("");
  const [maintenant, setMaintenant] = useState<string | undefined>();
  const cal = useLiveQuery(() => (planeteId ? db.calendriers.where("planeteId").equals(planeteId).first() : undefined), [planeteId]);
  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive && !estBrouillon(s)).toArray(), []) ?? [];
  const personnageFiltre = useLiveQuery(
    () => (filtrePersonnage ? db.entites.get(filtrePersonnage) : undefined),
    [filtrePersonnage],
  );
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive).toArray(), []) ?? [];
  const conteneurRef = useRef<HTMLDivElement>(null);
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null);

  const scenesKey = scenes.map((s) => `${s.id}:${s.modifieLe}`).join(",");

  useEffect(() => {
    if (!planeteId && racines.length > 0) setPlaneteId(racines[0].id);
  }, [racines.length, planeteId]);

  useEffect(() => {
    if (!planeteId) return;
    maintenantHorloge(planeteId).then((d) => {
      setMaintenant(d ? formaterDate(cal ?? undefined, d) : undefined);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planeteId, cal?.id, scenesKey]);

  const evenements: EvenementFrise[] = useMemo(() => {
    if (!planeteId) return [];
    const joursParAn = cal?.joursParAn ?? 480;
    const res: EvenementFrise[] = [];
    for (const scene of scenes) {
      if (filtreArc && scene.arcId !== filtreArc) continue;
      for (const seg of scene.segments) {
        if (!seg.lieuId || !seg.date) continue;
        const presents = seg.presences.filter((p) => p.role === "present").map((p) => p.entiteId);
        if (filtrePersonnage && !presents.includes(filtrePersonnage)) continue;
        res.push({
          sceneId: scene.id,
          titre: scene.titre,
          segmentOrdre: seg.ordre,
          jourAbsolu: jourAbsolu(seg.date.an, seg.date.jour, seg.date.heure, joursParAn),
          personnages: presents,
          lieuId: seg.lieuId,
        });
      }
    }
    return res.sort((a, b) => a.jourAbsolu - b.jourAbsolu);
  }, [scenes, planeteId, cal, filtrePersonnage, filtreArc]);

  function onTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      pinchRef.current = { distance: d, zoom };
    }
  }
  function onTouchMove(e: React.TouchEvent) {
    if (e.touches.length === 2 && pinchRef.current) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      const ratio = d / pinchRef.current.distance;
      setZoom(Math.min(8, Math.max(0.2, pinchRef.current.zoom * ratio)));
    }
  }

  const largeurParJour = 6 * zoom;
  const minJour = evenements[0]?.jourAbsolu ?? 0;
  const maxJour = evenements[evenements.length - 1]?.jourAbsolu ?? 1;
  const largeurTotale = Math.max(400, (maxJour - minJour + 10) * largeurParJour);

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Chronologie</h1>

      {racines.length > 1 ? (
        <select className="champ" value={planeteId} onChange={(e) => setPlaneteId(e.target.value)} style={{ marginBottom: 8 }}>
          {racines.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom}
            </option>
          ))}
        </select>
      ) : (
        racines.length === 0 && (
          <div className="texte-att" style={{ marginBottom: 8 }}>
            Aucun lieu avec horloge pour l'instant.
          </div>
        )
      )}

      <div className="grille-2" style={{ marginBottom: 8 }}>
        <button className="bouton" onClick={() => setFiltrePersonnageOuvert(true)}>
          {personnageFiltre?.nom ?? "Tous personnages"}
        </button>
        <select className="champ" value={filtreArc} onChange={(e) => setFiltreArc(e.target.value)}>
          <option value="">Tous arcs</option>
          {arcs.map((a) => (
            <option key={a.id} value={a.id}>
              {a.titre}
            </option>
          ))}
        </select>
      </div>

      {filtrePersonnageOuvert && (
        <>
          <div className="tiroir-fond" onClick={() => setFiltrePersonnageOuvert(false)} />
          <div className="feuille-basse">
            <div className="titre-h2" style={{ marginBottom: 8 }}>Filtrer par personnage</div>
            <button className="bouton" style={{ marginBottom: 8 }} onClick={() => { setFiltrePersonnage(""); setFiltrePersonnageOuvert(false); }}>
              Tous personnages
            </button>
            <SelecteurEntite
              valeur={filtrePersonnage}
              onChoisir={(id) => { setFiltrePersonnage(id); setFiltrePersonnageOuvert(false); }}
              typesAutorises={["personnage"]}
              autoriserCreation={false}
              onAnnuler={() => setFiltrePersonnageOuvert(false)}
            />
          </div>
        </>
      )}

      {maintenant && <div className="texte-att" style={{ marginBottom: 8 }}>Maintenant : {maintenant}</div>}

      <input type="range" min={0.2} max={8} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} style={{ width: "100%", marginBottom: 12 }} />

      <div
        ref={conteneurRef}
        className="scroll-x"
        style={{ position: "relative", height: 120, background: "var(--fond-eleve)", borderRadius: 12, border: "1px solid var(--bordure)" }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
      >
        <svg width={largeurTotale} height={120}>
          <line x1={0} y1={60} x2={largeurTotale} y2={60} stroke="var(--bordure)" />
          {evenements.map((ev, i) => {
            const x = (ev.jourAbsolu - minJour + 5) * largeurParJour;
            return (
              <g key={i} onClick={() => navigate(`/ecrire/${ev.sceneId}`)} style={{ cursor: "pointer" }}>
                <circle cx={x} cy={60} r={5} fill="var(--accent)" />
                <text x={x} y={45} fontSize={10} fill="var(--texte)" textAnchor="middle">
                  {ev.titre.length > 18 ? ev.titre.slice(0, 17) + "…" : ev.titre}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {evenements.length === 0 && <div className="texte-att" style={{ marginTop: 12 }}>Aucune scène ancrée sur cette horloge.</div>}
    </div>
  );
}
