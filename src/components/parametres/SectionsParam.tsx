import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronUp, ChevronDown } from "lucide-react";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { TypeEntite } from "@/types/entites";
import type { SectionDefinition } from "@/types/sections";
import { useTypesEntite } from "@/hooks/useTypesEntite";


export default function SectionsParam() {
  const { labelDe, ids: TOUS_TYPES } = useTypesEntite();
  const sections = useLiveQuery(() => db.sectionDefinitions.filter((s) => !s.archive).toArray(), []) ?? [];
  const [typeAffiche, setTypeAffiche] = useState<TypeEntite>("personnage");
  const [creation, setCreation] = useState(false);

  const duType = sections
    .filter((s) => s.sAppliqueA.includes(typeAffiche))
    .sort((a, b) => a.ordre - b.ordre);

  async function deplacer(section: SectionDefinition, sens: -1 | 1) {
    const idx = duType.findIndex((s) => s.id === section.id);
    const voisin = duType[idx + sens];
    if (!voisin) return;
    await db.sectionDefinitions.update(section.id, { ordre: voisin.ordre, modifieLe: maintenant() });
    await db.sectionDefinitions.update(voisin.id, { ordre: section.ordre, modifieLe: maintenant() });
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Sections de fiche</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        Chaque type d'entité a ses propres sections. Une fiche de personnage n'a donc rien à voir avec
        une fiche de lieu. Tout est modifiable ici.
      </p>

      <div className="grille-2" style={{ marginBottom: 16 }}>
        {TOUS_TYPES.map((t) => (
          <button
            key={t}
            className="bouton"
            style={typeAffiche === t ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => setTypeAffiche(t)}
          >
            {labelDe(t)}
          </button>
        ))}
      </div>

      <button className="bouton bouton-accent" style={{ marginBottom: 16 }} onClick={() => setCreation(true)}>
        + Nouvelle section pour « {labelDe(typeAffiche)} »
      </button>

      {creation && (
        <EditeurSection
          typeParDefaut={typeAffiche}
          ordreSuivant={sections.length}
          onFermer={() => setCreation(false)}
        />
      )}

      <div className="liste-simple">
        {duType.length === 0 && (
          <div className="texte-att">Aucune section pour ce type. La fiche n'affichera que les stats et les notes.</div>
        )}
        {duType.map((s, i) => (
          <LigneSection
            key={s.id}
            section={s}
            premier={i === 0}
            dernier={i === duType.length - 1}
            onMonter={() => deplacer(s, -1)}
            onDescendre={() => deplacer(s, 1)}
          />
        ))}
      </div>
    </div>
  );
}

function LigneSection({
  section,
  premier,
  dernier,
  onMonter,
  onDescendre,
}: {
  section: SectionDefinition;
  premier: boolean;
  dernier: boolean;
  onMonter: () => void;
  onDescendre: () => void;
}) {
  const [edition, setEdition] = useState(false);

  if (edition) {
    return <EditeurSection existante={section} onFermer={() => setEdition(false)} />;
  }

  return (
    <div className="carte-ui ligne-entre">
      <span onClick={() => setEdition(true)} style={{ cursor: "pointer", flex: 1 }}>
        {section.nom}
        {section.repliable && <span className="texte-att"> · repliée</span>}
        {section.sAppliqueA.length > 1 && (
          <span className="texte-att"> · {section.sAppliqueA.length} types</span>
        )}
      </span>
      <div style={{ display: "flex", gap: 4 }}>
        <button className="bouton-icone" onClick={onMonter} disabled={premier} aria-label="Monter">
          <ChevronUp size={16} strokeWidth={1.75} />
        </button>
        <button className="bouton-icone" onClick={onDescendre} disabled={dernier} aria-label="Descendre">
          <ChevronDown size={16} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}

function EditeurSection({
  existante,
  typeParDefaut,
  ordreSuivant,
  onFermer,
}: {
  existante?: SectionDefinition;
  typeParDefaut?: TypeEntite;
  ordreSuivant?: number;
  onFermer: () => void;
}) {
  const { labelDe, ids: TOUS_TYPES } = useTypesEntite();
  const [nom, setNom] = useState(existante?.nom ?? "");
  const [sAppliqueA, setSAppliqueA] = useState<TypeEntite[]>(
    existante?.sAppliqueA ?? (typeParDefaut ? [typeParDefaut] : []),
  );
  const [repliable, setRepliable] = useState(existante?.repliable ?? false);

  function toggleType(t: TypeEntite) {
    setSAppliqueA((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  async function sauvegarder() {
    const now = maintenant();
    if (existante) {
      await db.sectionDefinitions.update(existante.id, { nom, sAppliqueA, repliable, modifieLe: now });
    } else {
      await db.sectionDefinitions.add({
        id: genId(),
        nom,
        sAppliqueA,
        ordre: ordreSuivant ?? 0,
        repliable,
        archive: false,
        creeLe: now,
        modifieLe: now,
      });
    }
    onFermer();
  }

  async function supprimer() {
    if (!existante) return;
    if (!confirm(`Supprimer la section « ${existante.nom} » ? Le texte déjà écrit dans cette section sur les fiches ne sera plus affiché.`)) return;
    await db.sectionDefinitions.update(existante.id, { archive: true, modifieLe: maintenant() });
    onFermer();
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 12 }}>
      <input
        className="champ"
        placeholder="Nom de la section (ex : Apparence)"
        value={nom}
        autoFocus
        onChange={(e) => setNom(e.target.value)}
        style={{ marginBottom: 10 }}
      />

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Types concernés
      </div>
      <div className="grille-2" style={{ marginBottom: 10 }}>
        {TOUS_TYPES.map((t) => (
          <button
            key={t}
            className="bouton"
            style={sAppliqueA.includes(t) ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => toggleType(t)}
          >
            {labelDe(t)}
          </button>
        ))}
      </div>

      <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
        <input type="checkbox" checked={repliable} onChange={(e) => setRepliable(e.target.checked)} />
        Repliée par défaut sur la fiche
      </label>

      <div className="ligne-entre">
        {existante ? (
          <button className="bouton" style={{ color: "var(--rouge)" }} onClick={supprimer}>
            Supprimer
          </button>
        ) : (
          <button className="bouton" onClick={onFermer}>
            Annuler
          </button>
        )}
        <button
          className="bouton bouton-accent"
          disabled={!nom.trim() || sAppliqueA.length === 0}
          onClick={sauvegarder}
        >
          Enregistrer
        </button>
      </div>
    </div>
  );
}
