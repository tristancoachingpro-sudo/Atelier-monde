import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronUp, ChevronDown, X } from "lucide-react";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { TypeEntite } from "@/types/entites";
import type { SectionDefinition, TypeChamp } from "@/types/sections";
import { texteAuDate } from "@/types/champs";
import { useTypesEntite } from "@/hooks/useTypesEntite";

const LABELS_TYPE_CHAMP: Record<TypeChamp, string> = {
  texte: "Texte",
  date: "Date",
  nombre: "Nombre",
  choix: "Choix",
  booleen: "Booléen",
  couleur: "Couleur",
  liste: "Liste",
};
const TYPES_CHAMP: TypeChamp[] = ["texte", "date", "nombre", "choix", "booleen", "couleur", "liste"];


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
  const [typeChamp, setTypeChamp] = useState<TypeChamp>(existante?.typeChamp ?? "texte");
  const [options, setOptions] = useState<string[]>(existante?.options ?? []);
  const [nouvelleOption, setNouvelleOption] = useState("");
  const [choixMultiple, setChoixMultiple] = useState(existante?.choixMultiple ?? false);
  const [unite, setUnite] = useState(existante?.unite ?? "");
  const [aide, setAide] = useState(existante?.aide ?? "");
  const [nbRemplis, setNbRemplis] = useState(0);

  useEffect(() => {
    if (!existante) return;
    db.entites
      .filter((e) => existante.sAppliqueA.includes(e.type) && !!texteAuDate(e.champs[existante.id]))
      .count()
      .then(setNbRemplis);
  }, [existante]);

  function toggleType(t: TypeEntite) {
    setSAppliqueA((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  function ajouterOption() {
    const propre = nouvelleOption.trim();
    if (!propre || options.includes(propre)) return;
    setOptions([...options, propre]);
    setNouvelleOption("");
  }

  async function sauvegarder() {
    const now = maintenant();
    const patch = {
      nom,
      sAppliqueA,
      repliable,
      typeChamp,
      options: typeChamp === "choix" ? options : undefined,
      choixMultiple: typeChamp === "choix" ? choixMultiple : undefined,
      unite: typeChamp === "nombre" ? unite.trim() || undefined : undefined,
      aide: aide.trim() || undefined,
    };
    if (existante) {
      await db.sectionDefinitions.update(existante.id, { ...patch, modifieLe: now });
    } else {
      await db.sectionDefinitions.add({
        id: genId(),
        ...patch,
        ordre: ordreSuivant ?? 0,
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

      <div className="texte-att" style={{ marginBottom: 4 }}>
        Type de champ
      </div>
      <div className="grille-2" style={{ marginBottom: 10 }}>
        {TYPES_CHAMP.map((t) => (
          <button
            key={t}
            className="bouton"
            style={typeChamp === t ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => setTypeChamp(t)}
          >
            {LABELS_TYPE_CHAMP[t]}
          </button>
        ))}
      </div>

      {existante && existante.typeChamp !== typeChamp && nbRemplis > 0 && (
        <div className="texte-att" style={{ marginBottom: 10 }}>
          {nbRemplis} fiche{nbRemplis > 1 ? "s ont" : " a"} déjà une valeur dans ce champ : rien ne sera
          effacé, mais le nouvel affichage peut la rendre moins lisible telle quelle.
        </div>
      )}

      {typeChamp === "nombre" && (
        <input
          className="champ"
          placeholder="Unité (optionnelle, ex : habitants, po…)"
          value={unite}
          onChange={(e) => setUnite(e.target.value)}
          style={{ marginBottom: 10 }}
        />
      )}

      {typeChamp === "choix" && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
            {options.map((o) => (
              <span key={o} className="pastille">
                {o}
                <X size={12} strokeWidth={1.75} style={{ cursor: "pointer" }} onClick={() => setOptions(options.filter((x) => x !== o))} />
              </span>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
            <input
              className="champ"
              placeholder="Ajouter une option…"
              value={nouvelleOption}
              onChange={(e) => setNouvelleOption(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && ajouterOption()}
              style={{ flex: 1 }}
            />
            <button className="bouton" onClick={ajouterOption}>
              Ajouter
            </button>
          </div>
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="checkbox" checked={choixMultiple} onChange={(e) => setChoixMultiple(e.target.checked)} />
            Choix multiple
          </label>
        </div>
      )}

      <input
        className="champ"
        placeholder="Aide (optionnelle) — pour se souvenir de ce qu'on voulait y mettre"
        value={aide}
        onChange={(e) => setAide(e.target.value)}
        style={{ marginBottom: 10 }}
      />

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
