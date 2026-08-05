import type { DateJeu } from "@/types/temps";
import type { Calendrier } from "@/types/calendrier";
import { formaterDate, dateValide } from "@/lib/calendrier";

interface Props {
  valeur?: DateJeu;
  onChange: (v: DateJeu | undefined) => void;
  calendrier?: Calendrier;
  label?: string;
  /** si false, aucun bouton pour revenir à « depuis toujours » (date toujours requise) */
  effacable?: boolean;
}

/** Sélecteur de date commun à toute la saisie de DateJeu (An / Jour / Heure), avec aperçu
 * formaté via le calendrier concerné. Partagé entre Fiche, ChampReviseur, ZoneConsequences et
 * SelecteurLieuDate pour ne plus dupliquer cette saisie à la main. */
export default function SelecteurDateJeu({ valeur, onChange, calendrier, label, effacable = true }: Props) {
  const actif = valeur !== undefined;

  function set(patch: Partial<DateJeu>) {
    onChange({ an: 0, jour: 1, ...valeur, ...patch });
  }

  return (
    <div>
      {label && (
        <div className="texte-att" style={{ marginBottom: 4 }}>
          {label}
        </div>
      )}
      {!actif ? (
        <button className="bouton" onClick={() => set({})}>
          Depuis toujours — définir une date
        </button>
      ) : (
        <>
          <div className="grille-2" style={{ marginBottom: 6 }}>
            <label>
              <div className="texte-att">{calendrier?.nomEre ?? "An"}</div>
              <input
                className="champ"
                type="number"
                value={valeur.an}
                onChange={(e) => set({ an: Number(e.target.value) })}
              />
            </label>
            <label>
              <div className="texte-att">Jour</div>
              <input
                className="champ"
                type="number"
                min={1}
                value={valeur.jour}
                onChange={(e) => set({ jour: Number(e.target.value) })}
              />
            </label>
          </div>
          <label>
            <div className="texte-att">Heure (optionnel)</div>
            <input
              className="champ"
              type="number"
              min={0}
              max={(calendrier?.heuresParJour ?? 24) - 1}
              value={valeur.heure ?? ""}
              onChange={(e) => set({ heure: e.target.value === "" ? undefined : Number(e.target.value) })}
            />
          </label>
          <div className="texte-att" style={{ marginTop: 6 }}>
            {dateValide(calendrier, valeur) ? formaterDate(calendrier, valeur) : "Date hors calendrier"}
          </div>
          {effacable && (
            <button className="bouton" style={{ marginTop: 6 }} onClick={() => onChange(undefined)}>
              Effacer (depuis toujours)
            </button>
          )}
        </>
      )}
    </div>
  );
}
