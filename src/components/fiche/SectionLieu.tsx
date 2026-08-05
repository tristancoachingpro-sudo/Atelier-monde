import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useNavigate, Link } from "react-router-dom";
import { ArrowRight, ArrowLeft, ArrowLeftRight } from "lucide-react";
import { db } from "@/db/db";
import type { Entite, NiveauLieu } from "@/types/entites";
import { NIVEAUX_LIEU } from "@/types/entites";
import { sousArbre, enfantsDirects } from "@/lib/entites";
import { habitantsActuels } from "@/lib/position";
import { genId, maintenant } from "@/lib/id";
import { calendrierParDefaut } from "@/types/calendrier";
import { ID_MONDE } from "@/lib/monde";
import SelecteurEntite from "@/components/entite/SelecteurEntite";
import { formaterPourAffichage } from "@/lib/valeursChamp";

export default function SectionLieu({ entite }: { entite: Entite }) {
  const navigate = useNavigate();
  const [enfants, setEnfants] = useState<Entite[]>([]);
  const [habitants, setHabitants] = useState<Entite[]>([]);
  const [descendants, setDescendants] = useState<string[]>([]);
  const [changerParentOuvert, setChangerParentOuvert] = useState(false);
  const calendrier = useLiveQuery(() => db.calendriers.where("planeteId").equals(entite.id).first(), [entite.id]);
  const parentActuel = useLiveQuery(
    () => (entite.parentId ? db.entites.get(entite.parentId) : undefined),
    [entite.parentId],
  );
  const relations = useLiveQuery(
    () => db.relations.filter((r) => r.sourceId === entite.id || r.cibleId === entite.id).toArray(),
    [entite.id],
  ) ?? [];
  const typesRelation = useLiveQuery(() => db.typeRelationDefinitions.filter((d) => !d.archive).toArray(), []) ?? [];
  const autresIdsRelations = relations.map((r) => (r.sourceId === entite.id ? r.cibleId : r.sourceId));
  const autresEntitesRelations = useLiveQuery(() => db.entites.bulkGet(autresIdsRelations), [autresIdsRelations.join(",")]);
  const liensLieux = relations
    .map((r) => {
      const autreId = r.sourceId === entite.id ? r.cibleId : r.sourceId;
      const autre = autresEntitesRelations?.find((a) => a?.id === autreId);
      return autre && autre.type === "lieu" ? { relation: r, autre } : null;
    })
    .filter((v): v is { relation: (typeof relations)[number]; autre: Entite } => !!v);

  useEffect(() => {
    enfantsDirects(entite.id).then(setEnfants);
    sousArbre(entite.id).then((liste) => setDescendants(liste.map((l) => l.id)));
    habitantsActuels(entite.id).then(async (ids) => {
      const es = await db.entites.bulkGet(ids);
      setHabitants(es.filter((e): e is Entite => !!e));
    });
  }, [entite.id, entite.parentId]);

  async function creerCalendrier() {
    await db.calendriers.add({ id: genId(), ...calendrierParDefaut(entite.id), creeLe: maintenant() });
  }

  async function changerNiveau(niveau: NiveauLieu) {
    await db.entites.update(entite.id, { niveau, modifieLe: maintenant() });
  }

  async function changerParent(parentId: string) {
    await db.entites.update(entite.id, { parentId: parentId || undefined, modifieLe: maintenant() });
    setChangerParentOuvert(false);
  }

  const estMonde = entite.id === ID_MONDE;

  return (
    <>
      {!estMonde && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div className="titre-h2">Position</div>

          <div className="texte-att" style={{ marginBottom: 4 }}>
            Niveau
          </div>
          <select
            aria-label="Niveau"
            className="champ"
            value={entite.niveau ?? "lieu"}
            onChange={(e) => changerNiveau(e.target.value as NiveauLieu)}
            style={{ marginBottom: 10 }}
          >
            {NIVEAUX_LIEU.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>

          <div className="texte-att" style={{ marginBottom: 4 }}>
            Contenu dans
          </div>
          <div className="ligne-entre" style={{ marginBottom: 4 }}>
            <span>{parentActuel?.nom ?? "— Aucun (à la racine) —"}</span>
            <button className="bouton" onClick={() => setChangerParentOuvert(true)}>
              Changer
            </button>
          </div>
          <div className="texte-att" style={{ marginTop: 6, fontSize: "0.8rem" }}>
            C'est ce qui construit l'arbre : un lieu rattaché à un autre n'apparaît sur la carte qu'une
            fois qu'on est entré dans celui-ci. Sans parent choisi, un lieu se rattache à Eirval.
          </div>

          {changerParentOuvert && (
            <>
              <div className="tiroir-fond" onClick={() => setChangerParentOuvert(false)} />
              <div className="feuille-basse">
                <div className="titre-h2" style={{ marginBottom: 8 }}>Contenu dans</div>
                <button className="bouton" style={{ marginBottom: 8 }} onClick={() => changerParent("")}>
                  — Aucun (à la racine) —
                </button>
                <SelecteurEntite
                  valeur={entite.parentId}
                  onChoisir={changerParent}
                  typesAutorises={["lieu"]}
                  exclureIds={[entite.id, ...descendants]}
                  onAnnuler={() => setChangerParentOuvert(false)}
                />
              </div>
            </>
          )}
        </div>
      )}

      {!entite.parentId && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div className="titre-h2">Calendrier</div>
          {estMonde && (
            <div className="texte-att" style={{ marginBottom: 8 }}>
              L'horloge partagée par tous les lieux d'Eirval qui n'ont pas leur propre calendrier.
            </div>
          )}
          {calendrier ? (
            <>
              <div className="texte-att" style={{ marginBottom: 8 }}>
                {calendrier.nomEre ?? "An"} · {calendrier.joursParAn} jours/an · {calendrier.heuresParJour} h/jour
                {calendrier.mois && calendrier.mois.length > 0 && ` · ${calendrier.mois.length} mois`}
                {calendrier.saisons && calendrier.saisons.length > 0 && ` · ${calendrier.saisons.length} saisons`}
                {calendrier.nomsJours && calendrier.nomsJours.length > 0 && ` · semaine de ${calendrier.nomsJours.length} jours`}
              </div>
              <Link to="/parametres/calendriers" className="bouton" style={{ textDecoration: "none", display: "inline-flex" }}>
                Modifier le calendrier
              </Link>
            </>
          ) : (
            <button className="bouton" onClick={creerCalendrier}>
              Créer un calendrier
            </button>
          )}
        </div>
      )}

      {enfants.length > 0 && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div className="titre-h2">{estMonde ? "Régions et lieux" : "Sous-arbre"}</div>
          <div className="liste-simple">
            {enfants.map((e) => (
              <div key={e.id} className="pastille" style={{ cursor: "pointer" }} onClick={() => navigate(`/fiche/${e.id}`)}>
                {e.nom}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Habitants actuels</div>
        {habitants.length === 0 && <div className="texte-att">Personne, pour l'instant.</div>}
        <div className="liste-simple">
          {habitants.map((h) => (
            <div key={h.id} className="pastille" style={{ cursor: "pointer" }} onClick={() => navigate(`/fiche/${h.id}`)}>
              {h.nom}
            </div>
          ))}
        </div>
      </div>

      {liensLieux.length > 0 && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div className="titre-h2">Liens avec d'autres lieux</div>
          <div className="liste-simple">
            {liensLieux.map(({ relation: r, autre }) => {
              const typeDef = typesRelation.find((d) => d.id === r.typeDefId);
              const IconeFleche = r.orientation === "uni" ? (r.sourceId === entite.id ? ArrowRight : ArrowLeft) : ArrowLeftRight;
              const details = typeDef
                ? typeDef.champs
                    .map((c) => {
                      const brut = r.champs?.[c.id];
                      if (!brut) return null;
                      const affiche = formaterPourAffichage(c, brut);
                      return affiche ? `${c.nom} : ${affiche}` : null;
                    })
                    .filter(Boolean)
                    .join(" · ")
                : null;
              return (
                <div key={r.id} className="pastille" style={{ cursor: "pointer", flexDirection: "column", alignItems: "flex-start" }} onClick={() => navigate(`/fiche/${autre.id}`)}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    {r.type} <IconeFleche size={12} strokeWidth={1.75} /> {autre.nom}
                  </span>
                  {details && <span className="texte-att">{details}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
