import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { X } from "lucide-react";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import type { Entite } from "@/types/entites";
import type { DateJeu } from "@/types/temps";
import type { TypeChamp } from "@/types/sections";
import { ajouterRevisionChamp } from "@/lib/entites";
import ChampReviseur from "./ChampReviseur";

interface SectionAffichee {
  cle: string;
  nom: string;
  repliable: boolean;
  perso: boolean;
  typeChamp?: TypeChamp;
  options?: string[];
  choixMultiple?: boolean;
  unite?: string;
  aide?: string;
}

export default function SectionsFiche({ entite, dateAffichage }: { entite: Entite; dateAffichage?: DateJeu }) {
  const [ajout, setAjout] = useState(false);
  const [nomNouvelle, setNomNouvelle] = useState("");

  const defs = useLiveQuery(
    () => db.sectionDefinitions.filter((s) => !s.archive && s.sAppliqueA.includes(entite.type)).toArray(),
    [entite.type],
  ) ?? [];

  const duType: SectionAffichee[] = [...defs]
    .sort((a, b) => a.ordre - b.ordre)
    .map((s) => ({
      cle: s.id,
      nom: s.nom,
      repliable: s.repliable,
      perso: false,
      typeChamp: s.typeChamp,
      options: s.options,
      choixMultiple: s.choixMultiple,
      unite: s.unite,
      aide: s.aide,
    }));

  const perso: SectionAffichee[] = [...(entite.sectionsPerso ?? [])]
    .sort((a, b) => a.ordre - b.ordre)
    .map((s) => ({ cle: s.id, nom: s.nom, repliable: false, perso: true }));

  const sections = [...duType, ...perso];

  async function ajouterSectionPerso() {
    const nom = nomNouvelle.trim();
    if (!nom) return;
    const nouvelles = [
      ...(entite.sectionsPerso ?? []),
      { id: genId(), nom, ordre: (entite.sectionsPerso?.length ?? 0) },
    ];
    await db.entites.update(entite.id, { sectionsPerso: nouvelles, modifieLe: maintenant() });
    setNomNouvelle("");
    setAjout(false);
  }

  async function supprimerSectionPerso(cle: string) {
    if (!confirm("Retirer cette section de la fiche ? Le texte qu'elle contient sera perdu.")) return;
    const restantes = (entite.sectionsPerso ?? []).filter((s) => s.id !== cle);
    const champs = { ...entite.champs };
    delete champs[cle];
    await db.entites.update(entite.id, { sectionsPerso: restantes, champs, modifieLe: maintenant() });
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      {sections.length === 0 && (
        <div className="texte-att" style={{ marginBottom: 12 }}>
          Aucune section pour ce type d'entité.{" "}
          <Link to="/parametres/sections">Définir les sections de fiche</Link>
        </div>
      )}

      {sections.map((s) => (
        <div key={s.cle} style={{ position: "relative" }}>
          <ChampReviseur
            entiteId={entite.id}
            cle={s.cle}
            label={s.nom}
            aide={s.aide}
            typeChamp={s.typeChamp}
            options={s.options}
            choixMultiple={s.choixMultiple}
            unite={s.unite}
            champ={entite.champs[s.cle]}
            dateAffichage={dateAffichage}
            repliable={s.repliable}
            onAjouterRevision={(texte, depuisDate) => ajouterRevisionChamp(entite.id, s.cle, texte, depuisDate)}
          />
          {s.perso && !dateAffichage && (
            <button
              className="bouton-icone"
              style={{ position: "absolute", top: -4, right: 0, width: 28, height: 28 }}
              onClick={() => supprimerSectionPerso(s.cle)}
              aria-label={`Retirer la section ${s.nom}`}
            >
              <X size={14} strokeWidth={1.75} />
            </button>
          )}
        </div>
      ))}

      {!dateAffichage && (
        <div style={{ marginTop: 8 }}>
          {ajout ? (
            <div style={{ display: "flex", gap: 6 }}>
              <input
                className="champ"
                autoFocus
                placeholder="Nom de la section"
                value={nomNouvelle}
                onChange={(e) => setNomNouvelle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ajouterSectionPerso()}
              />
              <button className="bouton bouton-accent" onClick={ajouterSectionPerso} disabled={!nomNouvelle.trim()}>
                OK
              </button>
              <button className="bouton" onClick={() => setAjout(false)} aria-label="Annuler">
                <X size={15} strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <div className="ligne-entre">
              <button className="bouton" onClick={() => setAjout(true)}>
                + Section sur cette fiche
              </button>
              <Link to="/parametres/sections" className="texte-att" style={{ fontSize: "0.8rem" }}>
                Modifier le modèle du type
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
