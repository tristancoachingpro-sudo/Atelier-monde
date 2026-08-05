import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { mettreAJourEntite, basculerFavori } from "@/lib/entites";
import { connaissancesADate, ajouterConnaissance, supprimerConnaissance } from "@/lib/etats";
import { referenceMaintenant } from "@/lib/dateRef";
import MenuEntite from "@/components/entite/MenuEntite";
import type { Entite } from "@/types/entites";
import type { DateJeu } from "@/types/temps";
import type { Connaissance } from "@/types/etats";
import SectionsFiche from "./SectionsFiche";
import StatsSection from "./StatsSection";
import TextesSection from "./TextesSection";
import RelationsSection from "./RelationsSection";
import BacklinksSection from "./BacklinksSection";
import EtatActuelSection from "./EtatActuelSection";
import SectionLieu from "./SectionLieu";
import { useTypesEntite } from "@/hooks/useTypesEntite";

export default function Fiche() {
  const { labelDe } = useTypesEntite();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const entite = useLiveQuery(() => (id ? db.entites.get(id) : undefined), [id]);
  const [dateAffichage, setDateAffichage] = useState<DateJeu | undefined>();
  const [editionNom, setEditionNom] = useState(false);
  const [menuOuvert, setMenuOuvert] = useState(false);

  if (!entite) return null;

  return (
    <div className="ecran conteneur">
      <div className="ligne-entre" style={{ marginBottom: 4 }}>
        <span className="texte-att">{labelDe(entite.type)}</span>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            className="bouton-icone"
            onClick={() => basculerFavori(entite.id)}
            aria-label={entite.favori ? "Retirer des favoris" : "Ajouter aux favoris"}
            style={entite.favori ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
          >
            {entite.favori ? "★" : "☆"}
          </button>
          <button className="bouton" onClick={() => setDateAffichage(dateAffichage ? undefined : { an: 0, jour: 1 })}>
            📅 {dateAffichage ? "Retour au présent" : "Voir à une date"}
          </button>
          <button className="bouton-icone" onClick={() => setMenuOuvert(true)} aria-label="Actions">
            ⋯
          </button>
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

      <ConnaissancesSection entite={entite} dateAffichage={dateAffichage} />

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

      <button className="bouton" onClick={() => setMenuOuvert(true)}>
        ⋯ Renommer · changer de type · archiver · supprimer
      </button>

      {menuOuvert && (
        <MenuEntite
          entite={entite}
          onFermer={() => setMenuOuvert(false)}
          onSupprimee={() => navigate("/codex")}
        />
      )}
    </div>
  );
}

/** Ce que l'entité sait, daté — respecte le voyage temporel de la fiche (voir à une date). */
function ConnaissancesSection({ entite, dateAffichage }: { entite: Entite; dateAffichage?: DateJeu }) {
  const navigate = useNavigate();
  const [liste, setListe] = useState<Connaissance[]>([]);
  const [ajout, setAjout] = useState(false);
  const [sujet, setSujet] = useState("");
  const [an, setAn] = useState(0);
  const [jour, setJour] = useState(1);

  async function recharger() {
    const date = dateAffichage ?? (await referenceMaintenant());
    setListe(await connaissancesADate(entite.id, date));
  }

  useEffect(() => {
    recharger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entite.id, dateAffichage?.an, dateAffichage?.jour]);

  async function ajouterManuellement() {
    if (!sujet.trim()) return;
    await ajouterConnaissance({ titulaireId: entite.id, sujet: sujet.trim(), depuis: { an, jour } });
    setSujet("");
    setAjout(false);
    recharger();
  }

  async function retirer(id: string) {
    await supprimerConnaissance(id);
    recharger();
  }

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="ligne-entre" style={{ marginBottom: 8 }}>
        <div className="titre-h2" style={{ margin: 0 }}>
          Ce que {entite.nom} sait
        </div>
        {!ajout && (
          <button className="bouton-icone" onClick={() => setAjout(true)} aria-label="Ajouter une connaissance">
            +
          </button>
        )}
      </div>

      {liste.length === 0 && <div className="texte-att">Rien de particulier, pour l'instant.</div>}

      <div className="liste-simple" style={{ marginBottom: ajout ? 12 : 0 }}>
        {liste.map((c) => (
          <div key={c.id} className="pastille" style={{ justifyContent: "space-between" }}>
            <span
              style={{ cursor: c.sceneId ? "pointer" : undefined }}
              onClick={() => c.sceneId && navigate(`/ecrire/${c.sceneId}`)}
            >
              {c.sujet} <span className="texte-att">— an {c.depuis.an}, jour {c.depuis.jour}</span>
            </span>
            <button className="bouton-icone" style={{ width: 24, height: 24 }} onClick={() => retirer(c.id)}>
              ×
            </button>
          </div>
        ))}
      </div>

      {ajout && (
        <div>
          <input
            className="champ"
            placeholder="Quoi (ex : l'existence de la Faille)"
            value={sujet}
            onChange={(e) => setSujet(e.target.value)}
            style={{ marginBottom: 8 }}
            autoFocus
          />
          <div className="grille-2" style={{ marginBottom: 8 }}>
            <input className="champ" type="number" placeholder="An" value={an} onChange={(e) => setAn(Number(e.target.value))} />
            <input className="champ" type="number" placeholder="Jour" value={jour} onChange={(e) => setJour(Number(e.target.value))} />
          </div>
          <div className="ligne-entre">
            <button className="bouton" onClick={() => setAjout(false)}>
              Annuler
            </button>
            <button className="bouton bouton-accent" onClick={ajouterManuellement} disabled={!sujet.trim()}>
              Ajouter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
