import { useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp, Pencil, Trash2, X } from "lucide-react";
import type { ChampRevise } from "@/types/champs";
import { texteAuDate } from "@/types/champs";
import type { DateJeu } from "@/types/temps";
import type { TypeChamp } from "@/types/sections";
import { formaterDate } from "@/lib/calendrier";
import { modifierRevision, supprimerRevision } from "@/lib/entites";
import { serialiser, deserialiser, formaterPourAffichage } from "@/lib/valeursChamp";
import SelecteurDateJeu from "@/components/temps/SelecteurDateJeu";

interface Props {
  entiteId: string;
  cle: string;
  label: string;
  aide?: string;
  typeChamp?: TypeChamp;
  options?: string[];
  choixMultiple?: boolean;
  unite?: string;
  champ: ChampRevise | undefined;
  dateAffichage?: DateJeu;
  onAjouterRevision: (texte: string, depuisDate?: DateJeu) => void;
  repliable?: boolean;
}

/** Éditeur adapté au typeChamp de la section : le mécanisme de révision, l'affichage à une date
 * passée et l'historique restent identiques pour tous les types — seule cette partie change.
 * Exporté : les champs typés d'un type de relation (§8) réutilisent le même éditeur. */
export function EditeurValeur({
  type,
  options,
  choixMultiple,
  unite,
  brut,
  onChange,
}: {
  type: TypeChamp;
  options?: string[];
  choixMultiple?: boolean;
  unite?: string;
  brut: string;
  onChange: (brut: string) => void;
}) {
  if (type === "date") {
    const valeur = deserialiser("date", brut) as DateJeu | undefined;
    return <SelecteurDateJeu valeur={valeur} onChange={(v) => onChange(v ? serialiser("date", v) : "")} />;
  }

  if (type === "nombre") {
    const n = deserialiser("nombre", brut) as number | undefined;
    return (
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          className="champ"
          type="number"
          value={n ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? "" : serialiser("nombre", Number(e.target.value)))}
          style={{ flex: 1 }}
        />
        {unite && <span className="texte-att">{unite}</span>}
      </div>
    );
  }

  if (type === "booleen") {
    const b = brut === "true";
    return (
      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input type="checkbox" checked={b} onChange={(e) => onChange(serialiser("booleen", e.target.checked))} />
        {b ? "Oui" : "Non"}
      </label>
    );
  }

  if (type === "couleur") {
    return (
      <input
        className="champ"
        type="color"
        value={brut || "#808080"}
        onChange={(e) => onChange(e.target.value)}
        style={{ width: 60, padding: 2 }}
      />
    );
  }

  if (type === "choix") {
    const valeurs = ((deserialiser("choix", brut) as string[] | undefined) ?? []);
    const opts = options ?? [];
    function toggle(o: string) {
      if (choixMultiple) {
        onChange(serialiser("choix", valeurs.includes(o) ? valeurs.filter((x) => x !== o) : [...valeurs, o]));
      } else {
        onChange(serialiser("choix", valeurs.includes(o) ? [] : [o]));
      }
    }
    if (opts.length === 0) return <div className="texte-att">Aucune option définie pour ce champ.</div>;
    return (
      <div className="grille-2">
        {opts.map((o) => (
          <button
            key={o}
            className="bouton"
            style={valeurs.includes(o) ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => toggle(o)}
          >
            {o}
          </button>
        ))}
      </div>
    );
  }

  if (type === "liste") {
    const lignes = (deserialiser("liste", brut) as string[] | undefined) ?? [];
    function set(i: number, v: string) {
      const next = [...lignes];
      next[i] = v;
      onChange(serialiser("liste", next));
    }
    function ajouterLigne() {
      onChange(serialiser("liste", [...lignes, ""]));
    }
    function supprimerLigne(i: number) {
      onChange(serialiser("liste", lignes.filter((_, idx) => idx !== i)));
    }
    function deplacer(i: number, sens: -1 | 1) {
      const cible = i + sens;
      if (cible < 0 || cible >= lignes.length) return;
      const copie = [...lignes];
      [copie[i], copie[cible]] = [copie[cible], copie[i]];
      onChange(serialiser("liste", copie));
    }
    return (
      <div>
        {lignes.map((l, i) => (
          <div key={i} className="ligne-entre" style={{ gap: 4, marginBottom: 4 }}>
            <input className="champ" value={l} onChange={(e) => set(i, e.target.value)} style={{ flex: 1 }} />
            <button className="bouton-icone" onClick={() => deplacer(i, -1)} disabled={i === 0} aria-label="Monter">
              <ChevronUp size={13} strokeWidth={1.75} />
            </button>
            <button className="bouton-icone" onClick={() => deplacer(i, 1)} disabled={i === lignes.length - 1} aria-label="Descendre">
              <ChevronDown size={13} strokeWidth={1.75} />
            </button>
            <button className="bouton-icone" onClick={() => supprimerLigne(i)} aria-label="Supprimer">
              <X size={13} strokeWidth={1.75} />
            </button>
          </div>
        ))}
        <button className="bouton" onClick={ajouterLigne}>
          + Ligne
        </button>
      </div>
    );
  }

  return <textarea className="champ" rows={3} autoFocus value={brut} onChange={(e) => onChange(e.target.value)} />;
}

function LigneRevision({
  entiteId,
  cle,
  index,
  texte,
  depuisDate,
  type,
  options,
  choixMultiple,
  unite,
}: {
  entiteId: string;
  cle: string;
  index: number;
  texte: string;
  depuisDate?: DateJeu;
  type: TypeChamp;
  options?: string[];
  choixMultiple?: boolean;
  unite?: string;
}) {
  const [edition, setEdition] = useState(false);
  const [brutEdit, setBrutEdit] = useState(texte);
  const [dateEdit, setDateEdit] = useState<DateJeu | undefined>(depuisDate);

  async function enregistrer() {
    await modifierRevision(entiteId, cle, index, brutEdit, dateEdit);
    setEdition(false);
  }

  async function supprimer() {
    if (!confirm("Supprimer cette révision ? Cette action est irréversible.")) return;
    await supprimerRevision(entiteId, cle, index);
  }

  if (edition) {
    return (
      <div className="carte-ui" style={{ marginBottom: 8 }}>
        <div style={{ marginBottom: 8 }}>
          <EditeurValeur type={type} options={options} choixMultiple={choixMultiple} unite={unite} brut={brutEdit} onChange={setBrutEdit} />
        </div>
        <SelecteurDateJeu valeur={dateEdit} onChange={setDateEdit} />
        <div className="ligne-entre" style={{ marginTop: 8 }}>
          <button className="bouton" onClick={() => setEdition(false)}>
            Annuler
          </button>
          <button className="bouton bouton-accent" onClick={enregistrer}>
            Enregistrer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ligne-entre" style={{ alignItems: "flex-start", marginBottom: 8, gap: 8 }}>
      <div style={{ minWidth: 0 }}>
        <div className="texte-att">{depuisDate ? formaterDate(undefined, depuisDate) : "depuis toujours"}</div>
        <div style={{ whiteSpace: "pre-wrap" }}>{formaterPourAffichage({ typeChamp: type, unite }, texte)}</div>
      </div>
      <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
        <button className="bouton-icone" style={{ width: 28, height: 28 }} onClick={() => setEdition(true)} aria-label="Modifier">
          <Pencil size={13} strokeWidth={1.75} />
        </button>
        <button className="bouton-icone" style={{ width: 28, height: 28 }} onClick={supprimer} aria-label="Supprimer">
          <Trash2 size={13} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}

export default function ChampReviseur({
  entiteId,
  cle,
  label,
  aide,
  typeChamp,
  options,
  choixMultiple,
  unite,
  champ,
  dateAffichage,
  onAjouterRevision,
  repliable,
}: Props) {
  const type: TypeChamp = typeChamp ?? "texte";
  const [ouvert, setOuvert] = useState(!repliable);
  const [edition, setEdition] = useState(false);
  const [brut, setBrut] = useState("");
  const [dateNouvelle, setDateNouvelle] = useState<DateJeu | undefined>(undefined);
  const [historiqueOuvert, setHistoriqueOuvert] = useState(false);

  const valeurBrute = texteAuDate(champ, dateAffichage);
  const valeurAffichee = formaterPourAffichage({ typeChamp: type, unite }, valeurBrute);
  const nbRevisions = champ?.revisions.length ?? 0;

  function valider() {
    onAjouterRevision(brut, dateNouvelle);
    setBrut("");
    setEdition(false);
    setDateNouvelle(undefined);
  }

  return (
    <div style={{ marginBottom: 14 }}>
      <div className="ligne-entre" onClick={() => repliable && setOuvert((o) => !o)} style={{ cursor: repliable ? "pointer" : "default" }}>
        <div className="texte-att">{label}</div>
        {repliable && <span className="texte-att">{ouvert ? <ChevronDown size={14} strokeWidth={1.75} /> : <ChevronRight size={14} strokeWidth={1.75} />}</span>}
      </div>
      {aide && ouvert && (
        <div className="texte-att" style={{ fontSize: "0.78rem", marginBottom: 4 }}>
          {aide}
        </div>
      )}
      {ouvert && (
        <>
          {!edition ? (
            <div onClick={() => { setEdition(true); setBrut(valeurBrute); }} style={{ minHeight: 24, whiteSpace: "pre-wrap", cursor: "text" }}>
              {valeurAffichee || <span className="texte-att">— vide, tap pour écrire —</span>}
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 8 }}>
                <EditeurValeur type={type} options={options} choixMultiple={choixMultiple} unite={unite} brut={brut} onChange={setBrut} />
              </div>
              <SelecteurDateJeu valeur={dateNouvelle} onChange={setDateNouvelle} label="À partir de quelle date ?" />
              <div className="ligne-entre" style={{ marginTop: 8 }}>
                <button className="bouton" onClick={() => setEdition(false)}>
                  Annuler
                </button>
                <button className="bouton bouton-accent" onClick={valider}>
                  Enregistrer
                </button>
              </div>
            </div>
          )}

          {nbRevisions > 0 && (
            <div style={{ marginTop: 8 }}>
              <div
                className="texte-att"
                style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                onClick={() => setHistoriqueOuvert((o) => !o)}
              >
                {historiqueOuvert ? <ChevronDown size={13} strokeWidth={1.75} /> : <ChevronRight size={13} strokeWidth={1.75} />}
                Historique ({nbRevisions})
              </div>
              {historiqueOuvert && (
                <div style={{ marginTop: 8 }}>
                  {champ!.revisions.map((r, i) => (
                    <LigneRevision
                      key={i}
                      entiteId={entiteId}
                      cle={cle}
                      index={i}
                      texte={r.texte}
                      depuisDate={r.depuisDate}
                      type={type}
                      options={options}
                      choixMultiple={choixMultiple}
                      unite={unite}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
