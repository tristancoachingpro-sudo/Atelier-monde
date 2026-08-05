import { useState } from "react";
import { ChevronDown, ChevronRight, Pencil, Trash2 } from "lucide-react";
import type { ChampRevise } from "@/types/champs";
import { texteAuDate } from "@/types/champs";
import type { DateJeu } from "@/types/temps";
import { formaterDate } from "@/lib/calendrier";
import { modifierRevision, supprimerRevision } from "@/lib/entites";
import SelecteurDateJeu from "@/components/temps/SelecteurDateJeu";

interface Props {
  entiteId: string;
  cle: string;
  label: string;
  champ: ChampRevise | undefined;
  dateAffichage?: DateJeu;
  onAjouterRevision: (texte: string, depuisDate?: DateJeu) => void;
  repliable?: boolean;
}

function LigneRevision({
  entiteId,
  cle,
  index,
  texte,
  depuisDate,
}: {
  entiteId: string;
  cle: string;
  index: number;
  texte: string;
  depuisDate?: DateJeu;
}) {
  const [edition, setEdition] = useState(false);
  const [texteEdit, setTexteEdit] = useState(texte);
  const [dateEdit, setDateEdit] = useState<DateJeu | undefined>(depuisDate);

  async function enregistrer() {
    await modifierRevision(entiteId, cle, index, texteEdit, dateEdit);
    setEdition(false);
  }

  async function supprimer() {
    if (!confirm("Supprimer cette révision ? Cette action est irréversible.")) return;
    await supprimerRevision(entiteId, cle, index);
  }

  if (edition) {
    return (
      <div className="carte-ui" style={{ marginBottom: 8 }}>
        <textarea className="champ" rows={3} value={texteEdit} onChange={(e) => setTexteEdit(e.target.value)} style={{ marginBottom: 8 }} />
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
        <div style={{ whiteSpace: "pre-wrap" }}>{texte}</div>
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

export default function ChampReviseur({ entiteId, cle, label, champ, dateAffichage, onAjouterRevision, repliable }: Props) {
  const [ouvert, setOuvert] = useState(!repliable);
  const [edition, setEdition] = useState(false);
  const [texte, setTexte] = useState("");
  const [dateNouvelle, setDateNouvelle] = useState<DateJeu | undefined>(undefined);
  const [historiqueOuvert, setHistoriqueOuvert] = useState(false);

  const valeurActuelle = texteAuDate(champ, dateAffichage);
  const nbRevisions = champ?.revisions.length ?? 0;

  function valider() {
    onAjouterRevision(texte, dateNouvelle);
    setTexte("");
    setEdition(false);
    setDateNouvelle(undefined);
  }

  return (
    <div style={{ marginBottom: 14 }}>
      <div className="ligne-entre" onClick={() => repliable && setOuvert((o) => !o)} style={{ cursor: repliable ? "pointer" : "default" }}>
        <div className="texte-att">{label}</div>
        {repliable && <span className="texte-att">{ouvert ? <ChevronDown size={14} strokeWidth={1.75} /> : <ChevronRight size={14} strokeWidth={1.75} />}</span>}
      </div>
      {ouvert && (
        <>
          {!edition ? (
            <div onClick={() => { setEdition(true); setTexte(valeurActuelle); }} style={{ minHeight: 24, whiteSpace: "pre-wrap", cursor: "text" }}>
              {valeurActuelle || <span className="texte-att">— vide, tap pour écrire —</span>}
            </div>
          ) : (
            <div>
              <textarea
                className="champ"
                rows={3}
                autoFocus
                value={texte}
                onChange={(e) => setTexte(e.target.value)}
                style={{ marginBottom: 8 }}
              />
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
                    <LigneRevision key={i} entiteId={entiteId} cle={cle} index={i} texte={r.texte} depuisDate={r.depuisDate} />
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
