import { useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { CalendarDays, ImagePlus, MoreHorizontal, Star, X } from "lucide-react";
import { db } from "@/db/db";
import { mettreAJourEntite, tagsConnus } from "@/lib/entites";
import { redimensionnerImage } from "@/lib/image";
import MenuEntite from "@/components/entite/MenuEntite";
import type { DateJeu } from "@/types/temps";
import SelecteurDateJeu from "@/components/temps/SelecteurDateJeu";
import SectionsFiche from "./SectionsFiche";
import StatsSection from "./StatsSection";
import TextesSection from "./TextesSection";
import RelationsSection from "./RelationsSection";
import BacklinksSection from "./BacklinksSection";
import EtatActuelSection from "./EtatActuelSection";
import EtatsAppliquesSection from "./EtatsAppliquesSection";
import ModificateursSection from "./ModificateursSection";
import SectionLieu from "./SectionLieu";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { ID_MONDE } from "@/lib/monde";

export default function Fiche() {
  const { labelDe } = useTypesEntite();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const entite = useLiveQuery(() => (id ? db.entites.get(id) : undefined), [id]);
  const [dateAffichage, setDateAffichage] = useState<DateJeu | undefined>();
  const [editionNom, setEditionNom] = useState(false);
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [nouvelAlias, setNouvelAlias] = useState("");
  const [nouveauTag, setNouveauTag] = useState("");
  const tagsSuggeres = useLiveQuery(() => tagsConnus(), []) ?? [];
  const fileImageRef = useRef<HTMLInputElement>(null);

  if (!entite) return null;

  const estMonde = entite.id === ID_MONDE;

  function ajouterAlias() {
    const propre = nouvelAlias.trim();
    if (!propre || !entite || entite.alias.includes(propre)) return;
    mettreAJourEntite(entite.id, { alias: [...entite.alias, propre] });
    setNouvelAlias("");
  }

  function retirerAlias(a: string) {
    if (!entite) return;
    mettreAJourEntite(entite.id, { alias: entite.alias.filter((x) => x !== a) });
  }

  function ajouterTag() {
    const propre = nouveauTag.trim();
    if (!propre || !entite || (entite.tags ?? []).includes(propre)) return;
    mettreAJourEntite(entite.id, { tags: [...(entite.tags ?? []), propre] });
    setNouveauTag("");
  }

  function retirerTag(t: string) {
    if (!entite) return;
    mettreAJourEntite(entite.id, { tags: (entite.tags ?? []).filter((x) => x !== t) });
  }

  async function onChoisirImage(e: React.ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    e.target.value = "";
    if (!fichier || !entite) return;
    const dataUrl = await redimensionnerImage(fichier);
    mettreAJourEntite(entite.id, { imageDataUrl: dataUrl });
  }

  function retirerImage() {
    if (!entite) return;
    mettreAJourEntite(entite.id, { imageDataUrl: undefined });
  }

  return (
    <div className="ecran conteneur">
      <div className="ligne-entre" style={{ marginBottom: 4 }}>
        <span className="texte-att">{estMonde ? "Eirval" : labelDe(entite.type)}</span>
        <div style={{ display: "flex", gap: 6 }}>
          {!estMonde && (
            <button
              className="bouton-icone"
              aria-label={entite.epingle ? "Retirer des favoris" : "Épingler au Codex"}
              style={entite.epingle ? { borderColor: "var(--accent)" } : undefined}
              onClick={() => mettreAJourEntite(entite.id, { epingle: !entite.epingle })}
            >
              <Star size={18} strokeWidth={1.6} fill={entite.epingle ? "var(--accent)" : "none"} color={entite.epingle ? "var(--accent)" : "currentColor"} />
            </button>
          )}
          <button className="bouton" onClick={() => setDateAffichage(dateAffichage ? undefined : { an: 0, jour: 1 })}>
            <CalendarDays size={15} strokeWidth={1.6} />
            {dateAffichage ? "Retour au présent" : "Voir à une date"}
          </button>
          {!estMonde && (
            <button className="bouton-icone" onClick={() => setMenuOuvert(true)} aria-label="Actions">
              <MoreHorizontal size={18} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {!estMonde && (
        <div style={{ marginBottom: 8 }}>
          {entite.imageDataUrl ? (
            <div style={{ position: "relative", display: "inline-block" }}>
              <img
                src={entite.imageDataUrl}
                alt=""
                style={{ width: 96, height: 96, borderRadius: 12, objectFit: "cover" }}
              />
              <button
                className="bouton-icone"
                style={{ position: "absolute", top: -8, right: -8, width: 26, height: 26 }}
                onClick={retirerImage}
                aria-label="Retirer l'image"
              >
                <X size={13} strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <button className="bouton" onClick={() => fileImageRef.current?.click()}>
              <ImagePlus size={15} strokeWidth={1.75} />
              Ajouter une image
            </button>
          )}
          <input ref={fileImageRef} type="file" accept="image/*" hidden onChange={onChoisirImage} />
        </div>
      )}

      {editionNom ? (
        <input
          className="champ"
          style={{ fontSize: "1.4rem", marginBottom: 12 }}
          autoFocus
          defaultValue={entite.nom}
          onBlur={(e) => {
            mettreAJourEntite(entite.id, { nom: e.target.value });
            setEditionNom(false);
          }}
        />
      ) : (
        <h1 className="titre-h1" onClick={() => setEditionNom(true)}>
          {entite.nom}
        </h1>
      )}

      {!estMonde && !dateAffichage && (
        <div style={{ marginBottom: 16 }}>
          <div className="texte-att" style={{ marginBottom: 4 }}>
            Autres noms
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
            {entite.alias.map((a) => (
              <span key={a} className="pastille">
                {a}
                <X size={12} strokeWidth={1.75} style={{ cursor: "pointer" }} onClick={() => retirerAlias(a)} />
              </span>
            ))}
          </div>
          <input
            className="champ"
            placeholder="Ajouter un autre nom…"
            value={nouvelAlias}
            onChange={(e) => setNouvelAlias(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ajouterAlias()}
          />
          <div className="texte-att" style={{ marginTop: 4, fontSize: "0.8rem" }}>
            Ces noms permettent de retrouver l'entité dans la recherche et de la lier dans un texte.
          </div>
        </div>
      )}

      {!estMonde && !dateAffichage && (
        <div style={{ marginBottom: 16 }}>
          <div className="texte-att" style={{ marginBottom: 4 }}>
            Tags
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
            {(entite.tags ?? []).map((t) => (
              <span key={t} className="pastille">
                {t}
                <X size={12} strokeWidth={1.75} style={{ cursor: "pointer" }} onClick={() => retirerTag(t)} />
              </span>
            ))}
          </div>
          <input
            className="champ"
            list="tags-connus"
            placeholder="Ajouter un tag…"
            value={nouveauTag}
            onChange={(e) => setNouveauTag(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ajouterTag()}
          />
          <datalist id="tags-connus">
            {tagsSuggeres.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>
      )}

      {!estMonde && !dateAffichage && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <SelecteurDateJeu
            valeur={entite.dateApparition}
            onChange={(v) => mettreAJourEntite(entite.id, { dateApparition: v })}
            label="Apparaît à partir de"
          />
        </div>
      )}

      {dateAffichage && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <SelecteurDateJeu
            valeur={dateAffichage}
            onChange={(v) => setDateAffichage(v ?? { an: 0, jour: 1 })}
            label="Voir la fiche telle qu'elle était à :"
            effacable={false}
          />
        </div>
      )}

      {!dateAffichage && <EtatActuelSection entite={entite} />}

      {entite.type === "lieu" && <SectionLieu entite={entite} />}

      <SectionsFiche entite={entite} dateAffichage={dateAffichage} />

      {!dateAffichage && <StatsSection entite={entite} />}
      {!dateAffichage && <ModificateursSection entite={entite} />}
      {!dateAffichage && <EtatsAppliquesSection entite={entite} />}
      {!dateAffichage && <TextesSection entite={entite} />}
      {!dateAffichage && <RelationsSection entiteId={entite.id} />}
      {!dateAffichage && <BacklinksSection entiteId={entite.id} />}

      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Notes en vrac</div>
        <textarea
          className="champ"
          rows={4}
          defaultValue={entite.notesEnVrac}
          onBlur={(e) => mettreAJourEntite(entite.id, { notesEnVrac: e.target.value })}
        />
      </div>

      {!estMonde && (
        <button className="bouton" onClick={() => setMenuOuvert(true)}>
          <MoreHorizontal size={16} strokeWidth={1.75} />
          Renommer · changer de type · archiver · supprimer
        </button>
      )}

      {menuOuvert && !estMonde && (
        <MenuEntite
          entite={entite}
          onFermer={() => setMenuOuvert(false)}
          onSupprimee={() => navigate("/codex")}
        />
      )}
    </div>
  );
}
