import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { CalendarDays, MoreHorizontal, Star } from "lucide-react";
import { db } from "@/db/db";
import { mettreAJourEntite } from "@/lib/entites";
import MenuEntite from "@/components/entite/MenuEntite";
import type { DateJeu } from "@/types/temps";
import SectionsFiche from "./SectionsFiche";
import StatsSection from "./StatsSection";
import TextesSection from "./TextesSection";
import RelationsSection from "./RelationsSection";
import BacklinksSection from "./BacklinksSection";
import EtatActuelSection from "./EtatActuelSection";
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

  if (!entite) return null;

  const estMonde = entite.id === ID_MONDE;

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

      {dateAffichage && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div className="texte-att" style={{ marginBottom: 6 }}>
            Voir la fiche telle qu'elle était à :
          </div>
          <div className="grille-2">
            <input
              className="champ"
              type="number"
              placeholder="An"
              value={dateAffichage.an}
              onChange={(e) => setDateAffichage({ ...dateAffichage, an: Number(e.target.value) })}
            />
            <input
              className="champ"
              type="number"
              placeholder="Jour"
              value={dateAffichage.jour}
              onChange={(e) => setDateAffichage({ ...dateAffichage, jour: Number(e.target.value) })}
            />
          </div>
        </div>
      )}

      {!dateAffichage && <EtatActuelSection entite={entite} />}

      {entite.type === "lieu" && <SectionLieu entite={entite} />}

      <SectionsFiche entite={entite} dateAffichage={dateAffichage} />

      {!dateAffichage && <StatsSection entite={entite} />}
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
