import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowUpDown, Download } from "lucide-react";
import { db } from "@/db/db";
import type { Entite, TypeEntite } from "@/types/entites";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { texteAuDate } from "@/types/champs";
import { formaterPourAffichage, valeurNumerique, deserialiser } from "@/lib/valeursChamp";
import { valeurEffective, formaterValeur, palierPourValeur, type StatDefinition } from "@/types/stats";
import type { SectionDefinition } from "@/types/sections";
import type { DateJeu } from "@/types/temps";
import { habitantsActuels } from "@/lib/position";
import { backlinksPour } from "@/lib/scenes";
import { tagsPopulaires } from "@/lib/entites";

type TypeColonne = "champ" | "stat" | "parent" | "habitants" | "scenes";

interface Colonne {
  id: string;
  nom: string;
  type: TypeColonne;
  def?: SectionDefinition | StatDefinition;
}

interface CelluleValeur {
  affichage: string;
  tri: number | string;
}

/** Vue tableau (§7) : relit les fiches existantes sans dupliquer la moindre donnée. C'est ce qui
 * rend enfin exploitable la démographie, l'économie, ou toute donnée chiffrée éparpillée sur les
 * fiches. */
export default function TableauView() {
  const navigate = useNavigate();
  const { labelDe, ids: TYPES } = useTypesEntite();
  const [typeAffiche, setTypeAffiche] = useState<TypeEntite>("personnage");
  const [colonnesActives, setColonnesActives] = useState<Set<string>>(new Set());
  const [tri, setTri] = useState<{ id: string; sens: 1 | -1 } | null>(null);
  const [tagFiltre, setTagFiltre] = useState("");

  const entites = useLiveQuery(() => db.entites.filter((e) => e.type === typeAffiche && !e.archive).toArray(), [typeAffiche]) ?? [];
  const toutesEntites = useLiveQuery(() => db.entites.filter((e) => !e.archive).toArray(), []) ?? [];
  const sectionDefs =
    useLiveQuery(() => db.sectionDefinitions.filter((s) => !s.archive && s.sAppliqueA.includes(typeAffiche)).toArray(), [typeAffiche]) ?? [];
  const statDefs =
    useLiveQuery(() => db.statDefinitions.filter((s) => !s.archive && s.sAppliqueA.includes(typeAffiche)).toArray(), [typeAffiche]) ?? [];
  const tagsFrequents = useLiveQuery(() => tagsPopulaires(15), []) ?? [];

  const parentsParId = useMemo(() => new Map(toutesEntites.map((e) => [e.id, e.nom])), [toutesEntites]);

  const entitesFiltrees = tagFiltre ? entites.filter((e) => (e.tags ?? []).includes(tagFiltre)) : entites;
  const cleEntites = entitesFiltrees.map((e) => e.id).join(",");

  const [calcules, setCalcules] = useState<Map<string, { habitants: number; scenes: number }>>(new Map());

  useEffect(() => {
    let annule = false;
    (async () => {
      const map = new Map<string, { habitants: number; scenes: number }>();
      for (const e of entitesFiltrees) {
        const [hab, back] = await Promise.all([habitantsActuels(e.id), backlinksPour(e.id)]);
        map.set(e.id, { habitants: hab.length, scenes: new Set(back.map((b) => b.sceneId)).size });
      }
      if (!annule) setCalcules(map);
    })();
    return () => {
      annule = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleEntites]);

  const colonnesDisponibles: Colonne[] = [
    ...sectionDefs
      .filter((s) => s.typeChamp && ["nombre", "choix", "booleen", "date"].includes(s.typeChamp))
      .map((s) => ({ id: `champ:${s.id}`, nom: s.nom, type: "champ" as const, def: s })),
    ...statDefs.map((s) => ({ id: `stat:${s.id}`, nom: s.nom, type: "stat" as const, def: s })),
    { id: "parent", nom: "Parent", type: "parent" as const },
    { id: "habitants", nom: "Habitants actuels", type: "habitants" as const },
    { id: "scenes", nom: "Nb de scènes", type: "scenes" as const },
  ];
  const cleColonnes = colonnesDisponibles.map((c) => c.id).join(",");

  useEffect(() => {
    setColonnesActives(new Set(colonnesDisponibles.map((c) => c.id)));
    setTri(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeAffiche, cleColonnes]);

  function toggleColonne(id: string) {
    setColonnesActives((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const colonnes = colonnesDisponibles.filter((c) => colonnesActives.has(c.id));

  function valeurCellule(e: Entite, col: Colonne): CelluleValeur {
    if (col.type === "champ") {
      const def = col.def as SectionDefinition;
      const brut = texteAuDate(e.champs[def.id]);
      const affichage = formaterPourAffichage(def, brut);
      if (def.typeChamp === "nombre") return { affichage, tri: valeurNumerique(def, brut) ?? -Infinity };
      if (def.typeChamp === "booleen") return { affichage, tri: brut === "true" ? 1 : 0 };
      if (def.typeChamp === "date") {
        const d = deserialiser("date", brut) as DateJeu | undefined;
        return { affichage, tri: d ? d.an * 100000 + d.jour : -Infinity };
      }
      return { affichage, tri: affichage };
    }
    if (col.type === "stat") {
      const def = col.def as StatDefinition;
      const v = valeurEffective(def, e.stats[def.id]);
      if (v === undefined) return { affichage: "", tri: -Infinity };
      const affichage = def.quantifiee ? formaterValeur(def, v) : palierPourValeur(def, v)?.nom ?? String(v);
      return { affichage, tri: v };
    }
    if (col.type === "parent") {
      const nom = e.parentId ? parentsParId.get(e.parentId) ?? "" : "";
      return { affichage: nom, tri: nom };
    }
    if (col.type === "habitants") {
      const n = calcules.get(e.id)?.habitants ?? 0;
      return { affichage: String(n), tri: n };
    }
    const n = calcules.get(e.id)?.scenes ?? 0;
    return { affichage: String(n), tri: n };
  }

  let lignes = entitesFiltrees.map((e) => ({
    entite: e,
    valeurs: Object.fromEntries(colonnes.map((c) => [c.id, valeurCellule(e, c)])) as Record<string, CelluleValeur>,
  }));

  if (tri) {
    const { id, sens } = tri;
    lignes = [...lignes].sort((a, b) => {
      const va = a.valeurs[id]?.tri ?? "";
      const vb = b.valeurs[id]?.tri ?? "";
      const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
      return cmp * sens;
    });
  } else {
    lignes = [...lignes].sort((a, b) => a.entite.nom.localeCompare(b.entite.nom));
  }

  function onTriColonne(id: string) {
    setTri((prev) => {
      if (!prev || prev.id !== id) return { id, sens: 1 };
      if (prev.sens === 1) return { id, sens: -1 };
      return null;
    });
  }

  const totaux = colonnes.map((c) => {
    const valeurs = lignes.map((l) => l.valeurs[c.id]?.tri).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    if (valeurs.length === 0) return null;
    const somme = valeurs.reduce((a, b) => a + b, 0);
    return { somme, moyenne: somme / valeurs.length };
  });

  function exporterCSV() {
    const entetes = ["Nom", ...colonnes.map((c) => c.nom)];
    const lignesCsv = lignes.map((l) => [l.entite.nom, ...colonnes.map((c) => l.valeurs[c.id]?.affichage ?? "")]);
    const csv = [entetes, ...lignesCsv]
      .map((ligne) => ligne.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tableau-${typeAffiche}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Vue tableau</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        Relit les fiches existantes, ne duplique rien.
      </p>

      <div className="grille-2" style={{ marginBottom: 16 }}>
        {TYPES.map((t) => (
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

      {tagsFrequents.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
          {tagsFrequents.map((t) => (
            <button
              key={t}
              className="pastille"
              style={tagFiltre === t ? { border: "1px solid var(--accent)", color: "var(--accent)" } : { border: "1px solid transparent" }}
              onClick={() => setTagFiltre((prev) => (prev === t ? "" : t))}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {colonnesDisponibles.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div className="texte-att" style={{ marginBottom: 4 }}>
            Colonnes
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {colonnesDisponibles.map((c) => (
              <button
                key={c.id}
                className="pastille"
                style={
                  colonnesActives.has(c.id)
                    ? { border: "1px solid var(--accent)", color: "var(--accent)" }
                    : { border: "1px solid transparent" }
                }
                onClick={() => toggleColonne(c.id)}
              >
                {c.nom}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="ligne-entre" style={{ marginBottom: 8 }}>
        <span className="texte-att">
          {lignes.length} {labelDe(typeAffiche)}
        </span>
        <button className="bouton" onClick={exporterCSV} disabled={lignes.length === 0}>
          <Download size={14} strokeWidth={1.75} />
          Exporter en CSV
        </button>
      </div>

      <div className="scroll-x">
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead>
            <tr>
              <th
                style={{
                  position: "sticky",
                  left: 0,
                  background: "var(--fond)",
                  textAlign: "left",
                  padding: "6px 10px",
                  borderBottom: "1px solid var(--bordure)",
                  minWidth: 140,
                }}
              >
                Nom
              </th>
              {colonnes.map((c) => (
                <th
                  key={c.id}
                  onClick={() => onTriColonne(c.id)}
                  style={{
                    cursor: "pointer",
                    textAlign: "left",
                    padding: "6px 10px",
                    borderBottom: "1px solid var(--bordure)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {c.nom}{" "}
                  {tri?.id === c.id ? (
                    tri.sens === 1 ? "▲" : "▼"
                  ) : (
                    <ArrowUpDown size={11} strokeWidth={1.75} style={{ display: "inline", opacity: 0.5 }} />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map(({ entite: e, valeurs }) => (
              <tr key={e.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/fiche/${e.id}`)}>
                <td
                  style={{
                    position: "sticky",
                    left: 0,
                    background: "var(--fond)",
                    padding: "6px 10px",
                    borderBottom: "1px solid var(--bordure)",
                  }}
                >
                  {e.nom}
                </td>
                {colonnes.map((c) => (
                  <td key={c.id} style={{ padding: "6px 10px", borderBottom: "1px solid var(--bordure)", whiteSpace: "nowrap" }}>
                    {valeurs[c.id]?.affichage}
                  </td>
                ))}
              </tr>
            ))}
            {lignes.length === 0 && (
              <tr>
                <td colSpan={colonnes.length + 1} className="texte-att" style={{ padding: 12 }}>
                  Aucune entité de ce type pour l'instant.
                </td>
              </tr>
            )}
          </tbody>
          {totaux.some((t) => t) && (
            <tfoot>
              <tr>
                <td style={{ position: "sticky", left: 0, background: "var(--fond)", padding: "6px 10px", fontWeight: 600 }}>
                  Totaux
                </td>
                {colonnes.map((c, i) => (
                  <td key={c.id} style={{ padding: "6px 10px", whiteSpace: "nowrap" }}>
                    {totaux[i] ? `∑ ${arrondiAffichage(totaux[i]!.somme)} · ⌀ ${arrondiAffichage(totaux[i]!.moyenne)}` : ""}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

function arrondiAffichage(n: number): string {
  return `${Math.round(n * 100) / 100}`;
}
