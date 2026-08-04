import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { estFantome } from "@/lib/entites";
import { referenceMaintenant } from "@/lib/dateRef";
import type { DateJeu } from "@/types/temps";
import { comparerDates } from "@/types/temps";
import type { Scene } from "@/types/scenes";
import { estBrouillon } from "@/types/scenes";
import type { Texte } from "@/types/textes";
import { motsDuTexte } from "@/types/textes";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { useAppuiLong } from "@/hooks/useAppuiLong";
import MenuTexte from "@/components/textes/MenuTexte";

/**
 * Un seul fil d'écriture, partagé entre la page d'accueil (reprise du dernier écrit) et le hub
 * "Écrire" (liste complète) : scènes et textes fusionnés, triés du plus récent au plus ancien.
 */
type EcritResume =
  | { kind: "scene"; id: string; titre: string; sousTitre: string; modifieLe: string; brouillon: boolean }
  | { kind: "texte"; id: string; titre: string; sousTitre: string; modifieLe: string };

function motsDeScene(s: Scene): number {
  return s.segments.reduce((acc, seg) => acc + (seg.texte.trim() ? seg.texte.trim().split(/\s+/).length : 0), 0);
}

function combinerEcrits(scenes: Scene[], textes: Texte[]): EcritResume[] {
  const items: EcritResume[] = [
    ...scenes.map((s): EcritResume => ({
      kind: "scene",
      id: s.id,
      titre: s.titre || "Sans titre",
      sousTitre: estBrouillon(s) ? "Brouillon" : `${s.segments.length} segment(s) · ${motsDeScene(s)} mots`,
      modifieLe: s.modifieLe,
      brouillon: estBrouillon(s),
    })),
    ...textes.map((t): EcritResume => ({
      kind: "texte",
      id: t.id,
      titre: t.titre,
      sousTitre: `${t.categorie} · ${motsDuTexte(t)} mots`,
      modifieLe: t.modifieLe,
    })),
  ];
  return items.sort((a, b) => b.modifieLe.localeCompare(a.modifieLe));
}

function motsTotalEcrits(scenes: Scene[], textes: Texte[]): number {
  return scenes.reduce((acc, s) => acc + motsDeScene(s), 0) + textes.reduce((acc, t) => acc + motsDuTexte(t), 0);
}

export default function Accueil() {
  const navigate = useNavigate();
  const { symboleDe, labelDe } = useTypesEntite();
  const [ref, setRef] = useState<DateJeu | undefined>();

  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const textes = useLiveQuery(() => db.textes.filter((t) => !t.archive).toArray(), []) ?? [];
  const entites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const arcs = useLiveQuery(() => db.arcs.filter((a) => !a.archive && a.statut === "en cours").toArray(), []) ?? [];

  useEffect(() => {
    referenceMaintenant().then(setRef);
  }, [scenes.length]);

  const ecrits = combinerEcrits(scenes, textes);
  const dernierEcrit = ecrits[0];
  const brouillons = ecrits.filter((e) => e.kind === "scene" && e.brouillon);

  const favoris = entites.filter((e) => e.favori);
  const fantomes = entites.filter(estFantome);
  const scenesJouees = scenes.filter((s) => !estBrouillon(s));
  const lieux = entites.filter((e) => e.type === "lieu");
  const mots = motsTotalEcrits(scenes, textes);

  let premiereDate: DateJeu | undefined;
  for (const s of scenesJouees) {
    for (const seg of s.segments) {
      if (!seg.date) continue;
      if (!premiereDate || comparerDates(seg.date, premiereDate) < 0) premiereDate = seg.date;
    }
  }

  return (
    <div className="ecran conteneur">
      <div className="accueil-hero">
        <h1 className="accueil-hero-titre">Atelier de Monde</h1>
        <p className="accueil-hero-sous">
          {ref
            ? premiereDate && (premiereDate.an !== ref.an || premiereDate.jour !== ref.jour)
              ? `Ton monde s'étend de l'an ${premiereDate.an}, jour ${premiereDate.jour}, à l'an ${ref.an}, jour ${ref.jour}.`
              : `Ton monde en est à l'an ${ref.an}, jour ${ref.jour}.`
            : "Page blanche totale. Rien n'a encore commencé."}
        </p>

        {dernierEcrit ? (
          <div
            className="reprendre-carte"
            onClick={() => navigate(dernierEcrit.kind === "scene" ? `/ecrire/${dernierEcrit.id}` : `/texte/${dernierEcrit.id}`)}
          >
            <div className="reprendre-etiquette">Reprendre</div>
            <div className="reprendre-titre">{dernierEcrit.titre}</div>
            <div className="texte-att">{dernierEcrit.sousTitre}</div>
          </div>
        ) : (
          <div className="reprendre-carte" onClick={() => navigate("/ecrire/nouvelle")}>
            <div className="reprendre-titre">Page blanche. Commence à écrire.</div>
          </div>
        )}
      </div>

      {favoris.length > 0 && (
        <>
          <div className="titre-h2">Favoris</div>
          <div className="favoris-scroll">
            {favoris.map((f) => (
              <div key={f.id} className="favori-chip" onClick={() => navigate(`/fiche/${f.id}`)}>
                <span className="type">
                  {symboleDe(f.type)} {labelDe(f.type)}
                </span>
                <span className="nom">{f.nom}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {favoris.length === 0 && entites.length > 0 && (
        <p className="texte-att" style={{ marginBottom: 20 }}>
          Épingle tes personnages préférés (★ sur leur fiche) pour les retrouver ici.
        </p>
      )}

      <div className="titre-h2">En chiffres</div>
      <div className="stat-grid">
        <div className="stat-carte">
          <div className="stat-valeur">{mots}</div>
          <div className="stat-label">mots écrits</div>
        </div>
        <div className="stat-carte">
          <div className="stat-valeur">{entites.length}</div>
          <div className="stat-label">entités</div>
        </div>
        <div className="stat-carte">
          <div className="stat-valeur">{scenesJouees.length}</div>
          <div className="stat-label">scènes jouées</div>
        </div>
        <div className="stat-carte">
          <div className="stat-valeur">{lieux.length}</div>
          <div className="stat-label">lieux</div>
        </div>
        <div className="stat-carte">
          <div className="stat-valeur">{brouillons.length}</div>
          <div className="stat-label">brouillons</div>
        </div>
        <div className="stat-carte">
          <div className="stat-valeur">{arcs.length}</div>
          <div className="stat-label">arcs en cours</div>
        </div>
      </div>

      {fantomes.length > 0 && (
        <div className="carte-ui" style={{ marginBottom: 20, cursor: "pointer" }} onClick={() => navigate("/codex?fantomes=1")}>
          👻 {fantomes.length} nom{fantomes.length > 1 ? "s" : ""} en attente d'incarnation — jamais une obligation.
        </div>
      )}

      {brouillons.length > 0 && (
        <>
          <div className="titre-h2">Brouillons</div>
          <div className="liste-simple" style={{ marginBottom: 20 }}>
            {brouillons.map((b) => (
              <div key={b.id} className="carte-ui" style={{ cursor: "pointer" }} onClick={() => navigate(`/ecrire/${b.id}`)}>
                {b.titre}
              </div>
            ))}
          </div>
        </>
      )}

      {arcs.length > 0 && (
        <>
          <div className="titre-h2">Arcs en cours</div>
          <div className="liste-simple">
            {arcs.map((a) => (
              <div key={a.id} className="carte-ui">
                {a.titre}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

type Filtre = "tout" | "scenes" | "brouillons" | "textes";

/** Le hub d'écriture unifié : un seul onglet "Écrire" pour les scènes ancrées, les brouillons,
 * et les textes longs — plus besoin de choisir un onglet avant même de savoir quoi écrire. */
export function EcrireHub() {
  const navigate = useNavigate();
  const [filtre, setFiltre] = useState<Filtre>("tout");
  const [q, setQ] = useState("");
  const [menuTextePour, setMenuTextePour] = useState<Texte | null>(null);

  const scenes = useLiveQuery(() => db.scenes.filter((s) => !s.archive).toArray(), []) ?? [];
  const textes = useLiveQuery(() => db.textes.filter((t) => !t.archive).toArray(), []) ?? [];
  const textesParId = new Map(textes.map((t) => [t.id, t]));

  const ecrits = combinerEcrits(scenes, textes);

  const ql = q.trim().toLowerCase();
  const visibles = ecrits
    .filter((e) => {
      if (filtre === "scenes") return e.kind === "scene" && !e.brouillon;
      if (filtre === "brouillons") return e.kind === "scene" && e.brouillon;
      if (filtre === "textes") return e.kind === "texte";
      return true;
    })
    .filter((e) => !ql || e.titre.toLowerCase().includes(ql));

  function ouvrir(e: EcritResume) {
    navigate(e.kind === "scene" ? `/ecrire/${e.id}` : `/texte/${e.id}`);
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Écrire</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        Un seul endroit pour tout ce que tu écris : scènes ancrées dans le monde, brouillons, et
        textes longs sans contrainte.
      </p>

      <div className="grille-2" style={{ marginBottom: 12 }}>
        <button className="bouton bouton-accent" onClick={() => navigate("/ecrire/nouvelle")}>
          + Nouvelle scène
        </button>
        <button className="bouton" onClick={() => navigate("/texte/nouveau")}>
          + Texte long
        </button>
      </div>

      <input
        className="champ"
        placeholder="Chercher un titre…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={{ marginBottom: 12 }}
      />

      <div className="scroll-x" style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {(
          [
            ["tout", "Tout"],
            ["scenes", "Scènes"],
            ["brouillons", "Brouillons"],
            ["textes", "Textes"],
          ] as [Filtre, string][]
        ).map(([val, label]) => (
          <button
            key={val}
            className="bouton"
            style={{
              whiteSpace: "nowrap",
              ...(filtre === val ? { borderColor: "var(--accent)", color: "var(--accent)" } : {}),
            }}
            onClick={() => setFiltre(val)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="liste-simple">
        {visibles.length === 0 && (
          <div className="texte-att">
            {ecrits.length === 0 ? "Page blanche. Commence à écrire." : "Rien ne correspond."}
          </div>
        )}
        {visibles.map((e) => (
          <LigneEcrit
            key={`${e.kind}:${e.id}`}
            ecrit={e}
            onOuvrir={() => ouvrir(e)}
            onMenu={e.kind === "texte" ? () => setMenuTextePour(textesParId.get(e.id) ?? null) : undefined}
          />
        ))}
      </div>

      {menuTextePour && <MenuTexte texte={menuTextePour} onFermer={() => setMenuTextePour(null)} />}

      {textes.length > 0 && (
        <div className="texte-att" style={{ marginTop: 12, fontSize: "0.8rem" }}>
          Appui long sur un texte pour le renommer, l'archiver ou le supprimer.
        </div>
      )}
    </div>
  );
}

function LigneEcrit({ ecrit, onOuvrir, onMenu }: { ecrit: EcritResume; onOuvrir: () => void; onMenu?: () => void }) {
  const { handlers, aDeclenche } = useAppuiLong(() => onMenu?.());

  return (
    <div
      className="carte-ui"
      style={{ cursor: "pointer", WebkitTouchCallout: "none", userSelect: "none" }}
      {...(onMenu ? handlers : {})}
      onClick={() => {
        if (aDeclenche()) return;
        onOuvrir();
      }}
    >
      <div className="ligne-entre">
        <span style={{ fontFamily: "var(--police-titre)", fontSize: "1.05rem" }}>
          {ecrit.kind === "scene" ? (ecrit.brouillon ? "📝 " : "✎ ") : "📚 "}
          {ecrit.titre}
        </span>
      </div>
      <div className="texte-att">{ecrit.sousTitre}</div>
    </div>
  );
}
