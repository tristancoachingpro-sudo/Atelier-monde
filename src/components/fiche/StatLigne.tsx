import { useEffect, useState } from "react";
import { db } from "@/db/db";
import type { Entite } from "@/types/entites";
import { formaterValeur, palierPourValeur, milieuPalier, type StatDefinition } from "@/types/stats";
import { calculerStat } from "@/lib/modificateurs";
import { maintenant } from "@/lib/id";

export default function StatLigne({ entite, def }: { entite: Entite; def: StatDefinition }) {
  const sv = entite.stats[def.id];
  const [valeurTxt, setValeurTxt] = useState(sv?.valeur !== undefined ? String(sv.valeur) : "");
  const [palierId, setPalierId] = useState(sv?.palierId ?? "");
  const [calcul, setCalcul] = useState<{ base?: number; effective?: number; details: { source: string; deltaPaliers: number }[] }>({ details: [] });
  const [proposerNouveauPalier, setProposerNouveauPalier] = useState<{ valeur: number } | null>(null);

  useEffect(() => {
    calculerStat(entite, def).then(setCalcul);
  }, [entite, def, sv?.valeur, sv?.palierId]);

  async function sauvegarderValeur(v: string) {
    setValeurTxt(v);
    const n = parseFloat(v);
    if (Number.isNaN(n)) return;
    const p = palierPourValeur(def, n);
    if (!p) {
      setProposerNouveauPalier({ valeur: n });
      return;
    }
    setPalierId(p.id);
    await db.entites.update(entite.id, {
      stats: { ...entite.stats, [def.id]: { statId: def.id, valeur: n, palierId: p.id } },
      modifieLe: maintenant(),
    });
  }

  async function sauvegarderPalier(pid: string) {
    setPalierId(pid);
    const p = def.paliers.find((pp) => pp.id === pid);
    setValeurTxt(p ? String(milieuPalier(p)) : "");
    await db.entites.update(entite.id, {
      stats: { ...entite.stats, [def.id]: { statId: def.id, palierId: pid, valeur: undefined } },
      modifieLe: maintenant(),
    });
  }

  async function creerNouveauPalier(nom: string, min: number, max: number) {
    if (!proposerNouveauPalier) return;
    const tries = [...def.paliers].sort((a, b) => a.ordre - b.ordre);
    const auDessus = proposerNouveauPalier.valeur > (tries[tries.length - 1]?.max ?? 0);
    const nouveauPalier = {
      id: crypto.randomUUID(),
      ordre: auDessus ? tries.length : -1,
      nom,
      min,
      max,
    };
    let nouveauxPaliers = [...tries, nouveauPalier];
    if (!auDessus) {
      nouveauxPaliers = [nouveauPalier, ...tries].map((p, i) => ({ ...p, ordre: i }));
    } else {
      nouveauxPaliers = nouveauxPaliers.map((p, i) => ({ ...p, ordre: i }));
    }
    await db.statDefinitions.update(def.id, { paliers: nouveauxPaliers, modifieLe: maintenant() });
    await db.entites.update(entite.id, {
      stats: { ...entite.stats, [def.id]: { statId: def.id, valeur: proposerNouveauPalier.valeur, palierId: nouveauPalier.id } },
      modifieLe: maintenant(),
    });
    setProposerNouveauPalier(null);
  }

  return (
    <div style={{ marginBottom: 10 }}>
      <div className="texte-att">{def.nom}</div>
      <div style={{ display: "flex", gap: 6 }}>
        <select className="champ" style={{ flex: 1 }} value={palierId} onChange={(e) => sauvegarderPalier(e.target.value)}>
          <option value="">—</option>
          {[...def.paliers].sort((a, b) => a.ordre - b.ordre).map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom}
            </option>
          ))}
        </select>
        {def.quantifiee && (
          <input
            className="champ"
            style={{ width: 100 }}
            type="number"
            value={valeurTxt}
            onChange={(e) => sauvegarderValeur(e.target.value)}
          />
        )}
      </div>

      {proposerNouveauPalier && (
        <FormeNouveauPalier
          valeur={proposerNouveauPalier.valeur}
          onValider={creerNouveauPalier}
          onAnnuler={() => setProposerNouveauPalier(null)}
        />
      )}

      {def.quantifiee && calcul.effective !== undefined && (
        <div className="texte-att" style={{ marginTop: 2 }}>
          Effectif : {formaterValeur(def, calcul.effective)}
          {calcul.details.length > 0 && (
            <span> ({calcul.details.map((d) => `${d.source} ${d.deltaPaliers > 0 ? "+" : ""}${d.deltaPaliers}`).join(", ")})</span>
          )}
        </div>
      )}
    </div>
  );
}

function FormeNouveauPalier({
  valeur,
  onValider,
  onAnnuler,
}: {
  valeur: number;
  onValider: (nom: string, min: number, max: number) => void;
  onAnnuler: () => void;
}) {
  const [nom, setNom] = useState("");
  const [min, setMin] = useState(valeur);
  const [max, setMax] = useState(valeur);
  return (
    <div className="carte-ui" style={{ marginTop: 6 }}>
      <div style={{ marginBottom: 6 }}>Aucun palier ne contient cette valeur. Créer un nouveau palier ?</div>
      <input className="champ" placeholder="Nom du palier" value={nom} onChange={(e) => setNom(e.target.value)} style={{ marginBottom: 6 }} />
      <div className="grille-2" style={{ marginBottom: 6 }}>
        <input className="champ" type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} />
        <input className="champ" type="number" value={max} onChange={(e) => setMax(Number(e.target.value))} />
      </div>
      <div className="ligne-entre">
        <button className="bouton" onClick={onAnnuler}>
          Annuler
        </button>
        <button className="bouton bouton-accent" disabled={!nom.trim()} onClick={() => onValider(nom.trim(), min, max)}>
          Créer
        </button>
      </div>
    </div>
  );
}
