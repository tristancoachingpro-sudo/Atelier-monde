import { X, Plus } from "lucide-react";
import type { PartRoue } from "@/types/roue";
import { pourcentVersMicro, microVersPourcent, sommeMicro, ECHELLE_MICRO } from "@/types/roue";
import { genId } from "@/lib/id";

interface Props {
  parts: PartRoue[];
  onChange: (parts: PartRoue[]) => void;
}

export default function EditionPoids({ parts, onChange }: Props) {
  const total = sommeMicro(parts);
  const totalPct = microVersPourcent(total);

  function majLibelle(id: string, libelle: string) {
    onChange(parts.map((p) => (p.id === id ? { ...p, libelle } : p)));
  }

  function majPoids(id: string, txt: string) {
    const n = parseFloat(txt.replace(",", "."));
    onChange(parts.map((p) => (p.id === id ? { ...p, poidsMicro: Number.isNaN(n) ? 0n : pourcentVersMicro(n) } : p)));
  }

  function ajouter() {
    onChange([...parts, { id: genId(), libelle: "", poidsMicro: 0n }]);
  }

  function retirer(id: string) {
    onChange(parts.filter((p) => p.id !== id));
  }

  function repartirLeReste() {
    const manque = ECHELLE_MICRO - total;
    if (manque <= 0n || parts.length === 0) return;
    const part = manque / BigInt(parts.length);
    const reste = manque - part * BigInt(parts.length);
    onChange(parts.map((p, i) => ({ ...p, poidsMicro: p.poidsMicro + part + (i === 0 ? reste : 0n) })));
  }

  return (
    <div>
      <div className="liste-simple" style={{ marginBottom: 8 }}>
        {parts.map((p) => (
          <div key={p.id} style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input className="champ" placeholder="Libellé" value={p.libelle} onChange={(e) => majLibelle(p.id, e.target.value)} style={{ flex: 3 }} />
            <input
              className="champ"
              type="number"
              step="any"
              value={p.poidsMicro === 0n ? "" : microVersPourcent(p.poidsMicro)}
              onChange={(e) => majPoids(p.id, e.target.value)}
              style={{ flex: 1, minWidth: 70 }}
            />
            <span className="texte-att">%</span>
            <button className="bouton-icone" onClick={() => retirer(p.id)} aria-label="Retirer">
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        ))}
      </div>

      <div className="ligne-entre">
        <button className="bouton" onClick={ajouter}>
          <Plus size={14} strokeWidth={1.75} />
          Part
        </button>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {totalPct < 100 && (
            <button className="bouton" onClick={repartirLeReste}>
              Répartir le reste
            </button>
          )}
          <span style={{ color: totalPct === 100 ? "var(--vert)" : "var(--rouge)" }}>{totalPct} %</span>
        </div>
      </div>
    </div>
  );
}
