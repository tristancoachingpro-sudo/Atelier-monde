import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowUp } from "lucide-react";
import { db } from "@/db/db";
import { habitantsActuels } from "@/lib/position";
import { NIVEAUX_LIEU, type Entite, type NiveauLieu } from "@/types/entites";
import MenuEntite from "@/components/entite/MenuEntite";
import { useAppuiLong } from "@/hooks/useAppuiLong";
import { ID_MONDE } from "@/lib/monde";

const COULEUR_NIVEAU: Record<string, string> = {
  region: "#6ac98f",
  ville: "#c9c96a",
  lieu: "#8f6ac9",
};

const LABEL_NIVEAU: Record<string, string> = {
  region: "Région",
  ville: "Ville",
  lieu: "Lieu",
};

function rayonNiveau(n: NiveauLieu | undefined): number {
  const idx = NIVEAUX_LIEU.indexOf(n ?? "lieu");
  return 26 - idx * 2;
}

interface NoeudCarte {
  entite: Entite;
  x: number;
  y: number;
  nbEnfants: number;
  nbHabitants: number;
}

export default function Carte() {
  const navigate = useNavigate();
  const lieux = useLiveQuery(() => db.entites.filter((e) => e.type === "lieu" && e.id !== ID_MONDE && !e.archive).toArray(), []) ?? [];

  /** nœud dans lequel on se trouve ; undefined = racine d'Eirval */
  const [courantId, setCourantId] = useState<string | undefined>(undefined);
  const [habitantsParLieu, setHabitantsParLieu] = useState<Record<string, number>>({});
  const [menuPour, setMenuPour] = useState<Entite | null>(null);

  const parId = useMemo(() => new Map(lieux.map((l) => [l.id, l])), [lieux]);

  // le nœud courant disparaît (suppression, archivage) : on remonte proprement
  useEffect(() => {
    if (courantId && lieux.length > 0 && !parId.has(courantId)) setCourantId(undefined);
  }, [courantId, parId, lieux.length]);

  const courant = courantId ? parId.get(courantId) : undefined;

  /** enfants directs du nœud courant ; à la racine, les nœuds sans parent connu */
  const enfants = useMemo(
    () =>
      lieux
        .filter((l) =>
          courantId ? l.parentId === courantId : !l.parentId || !parId.has(l.parentId),
        )
        .sort((a, b) => a.nom.localeCompare(b.nom)),
    [lieux, courantId, parId],
  );

  const idsEnfants = enfants.map((e) => e.id).join(",");

  useEffect(() => {
    (async () => {
      const map: Record<string, number> = {};
      for (const e of enfants) map[e.id] = (await habitantsActuels(e.id)).length;
      setHabitantsParLieu(map);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsEnfants]);

  /** fil d'Ariane : chaîne des ancêtres du nœud courant */
  const chemin = useMemo(() => {
    const res: Entite[] = [];
    let c = courant;
    const vus = new Set<string>();
    while (c && !vus.has(c.id)) {
      vus.add(c.id);
      res.unshift(c);
      c = c.parentId ? parId.get(c.parentId) : undefined;
    }
    return res;
  }, [courant, parId]);

  // disposition en cercle : lisible au pouce, sans chevauchement d'étiquettes
  const largeur = 340;
  const hauteur = Math.max(300, 200 + enfants.length * 8);
  const cx = largeur / 2;
  const cy = hauteur / 2;
  const rayonCercle = Math.min(cx, cy) - 60;

  const noeuds: NoeudCarte[] = enfants.map((e, i) => {
    const angle = (i / Math.max(1, enfants.length)) * Math.PI * 2 - Math.PI / 2;
    const r = enfants.length === 1 ? 0 : rayonCercle;
    return {
      entite: e,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      nbEnfants: lieux.filter((l) => l.parentId === e.id).length,
      nbHabitants: habitantsParLieu[e.id] ?? 0,
    };
  });

  if (lieux.length === 0) {
    return (
      <div className="ecran conteneur">
        <h1 className="titre-h1">Carte</h1>
        <div className="texte-att">
          Aucun lieu créé. La carte se dessine toute seule dès que l'arbre spatial existe.
        </div>
      </div>
    );
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Carte</h1>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center", marginBottom: 12 }}>
        <button
          className="bouton"
          style={!courantId ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          onClick={() => setCourantId(undefined)}
        >
          Eirval
        </button>
        {chemin.map((n) => (
          <span key={n.id} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span className="texte-att">›</span>
            <button
              className="bouton"
              style={n.id === courantId ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
              onClick={() => setCourantId(n.id)}
            >
              {n.nom}
            </button>
          </span>
        ))}
      </div>

      {courant && (
        <div className="carte-ui ligne-entre" style={{ marginBottom: 12 }}>
          <div>
            <div style={{ fontFamily: "var(--police-titre)" }}>{courant.nom}</div>
            <div className="texte-att">
              {LABEL_NIVEAU[courant.niveau ?? "lieu"]} · {enfants.length} enfant(s)
            </div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              className="bouton"
              onClick={() => setCourantId(courant.parentId && parId.has(courant.parentId) ? courant.parentId : undefined)}
            >
              <ArrowUp size={14} strokeWidth={1.75} />
              Remonter
            </button>
            <button className="bouton" onClick={() => navigate(`/fiche/${courant.id}`)}>
              Fiche
            </button>
          </div>
        </div>
      )}

      {enfants.length === 0 ? (
        <div className="carte-ui texte-att">
          {courant
            ? `Rien à l'intérieur de « ${courant.nom} » pour l'instant. Crée un lieu et donne-lui ce parent pour le voir apparaître ici.`
            : "Aucun lieu racine."}
        </div>
      ) : (
        <div style={{ background: "var(--fond-eleve)", borderRadius: 12, border: "1px solid var(--bordure)" }}>
          <svg width="100%" height={hauteur} viewBox={`0 0 ${largeur} ${hauteur}`}>
            {courant && noeuds.map((n) => (
              <line key={`l-${n.entite.id}`} x1={cx} y1={cy} x2={n.x} y2={n.y} stroke="var(--bordure)" />
            ))}
            {courant && enfants.length > 1 && (
              <circle cx={cx} cy={cy} r={5} fill="var(--bordure)" />
            )}
            {noeuds.map((n) => (
              <NoeudSVG
                key={n.entite.id}
                noeud={n}
                onDescendre={() => setCourantId(n.entite.id)}
                onFiche={() => navigate(`/fiche/${n.entite.id}`)}
                onMenu={() => setMenuPour(n.entite)}
              />
            ))}
          </svg>
        </div>
      )}

      <div className="texte-att" style={{ marginTop: 8, fontSize: "0.8rem" }}>
        Tap sur un nœud qui contient d'autres lieux pour entrer dedans, sinon la fiche s'ouvre.
        Appui long pour renommer, archiver ou supprimer.
      </div>

      {menuPour && <MenuEntite entite={menuPour} onFermer={() => setMenuPour(null)} />}
    </div>
  );
}

function NoeudSVG({
  noeud,
  onDescendre,
  onFiche,
  onMenu,
}: {
  noeud: NoeudCarte;
  onDescendre: () => void;
  onFiche: () => void;
  onMenu: () => void;
}) {
  const { handlers, aDeclenche } = useAppuiLong(onMenu);
  const r = rayonNiveau(noeud.entite.niveau);
  const aDesEnfants = noeud.nbEnfants > 0;

  return (
    <g
      transform={`translate(${noeud.x},${noeud.y})`}
      style={{ cursor: "pointer" }}
      {...handlers}
      onClick={() => {
        if (aDeclenche()) return;
        if (aDesEnfants) onDescendre();
        else onFiche();
      }}
    >
      <circle r={r} fill={COULEUR_NIVEAU[noeud.entite.niveau ?? "lieu"]} opacity={0.85} />
      {aDesEnfants && (
        <circle r={r + 5} fill="none" stroke={COULEUR_NIVEAU[noeud.entite.niveau ?? "lieu"]} strokeWidth={1.5} opacity={0.6} />
      )}
      <text y={4} fontSize={11} fill="#14140f" textAnchor="middle" fontWeight="600">
        {aDesEnfants ? noeud.nbEnfants : ""}
      </text>
      <text y={-r - 8} fontSize={11} fill="var(--texte)" textAnchor="middle">
        {noeud.entite.nom.length > 16 ? noeud.entite.nom.slice(0, 15) + "…" : noeud.entite.nom}
      </text>
      <text y={r + 14} fontSize={9} fill="var(--texte-att)" textAnchor="middle">
        {LABEL_NIVEAU[noeud.entite.niveau ?? "lieu"]}
        {noeud.nbHabitants > 0 ? ` · ⚑${noeud.nbHabitants}` : ""}
      </text>
    </g>
  );
}
