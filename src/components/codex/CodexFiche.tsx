import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db/db";
import { texteAuDate } from "@/types/champs";
import { formaterPourAffichage } from "@/lib/valeursChamp";
import { ambianceEffective } from "@/lib/ambiance";
import type { Ambiance } from "@/types/ambiances";
import { positionActuelle } from "@/lib/position";
import { backlinksPour, type Backlink } from "@/lib/scenes";
import type { SectionDefinition } from "@/types/sections";
import { useTypesEntite } from "@/hooks/useTypesEntite";

export default function CodexFiche() {
  const { labelDe } = useTypesEntite();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const entite = useLiveQuery(() => (id ? db.entites.get(id) : undefined), [id]);
  const [ambiance, setAmbiance] = useState<Ambiance | null>(null);
  const [liens, setLiens] = useState<Backlink[]>([]);
  const [positionNom, setPositionNom] = useState<string | null>(null);

  const typeEntite = entite?.type;
  const defs = useLiveQuery<SectionDefinition[]>(
    () =>
      typeEntite
        ? db.sectionDefinitions.filter((s) => !s.archive && s.sAppliqueA.includes(typeEntite)).toArray()
        : Promise.resolve<SectionDefinition[]>([]),
    [typeEntite],
  ) ?? [];

  const sections = [
    ...[...defs]
      .sort((a, b) => a.ordre - b.ordre)
      .map((s) => ({ cle: s.id, nom: s.nom, typeChamp: s.typeChamp, unite: s.unite })),
    ...[...(entite?.sectionsPerso ?? [])]
      .sort((a, b) => a.ordre - b.ordre)
      .map((s) => ({ cle: s.id, nom: s.nom, typeChamp: undefined, unite: undefined })),
  ];

  useEffect(() => {
    if (!entite) return;
    ambianceEffective(entite).then(setAmbiance);
    backlinksPour(entite.id).then(setLiens);
    if (entite.type !== "lieu") {
      positionActuelle(entite.id).then(async (p) => {
        if (p) {
          const lieu = await db.entites.get(p.lieuId);
          setPositionNom(lieu?.nom ?? null);
        }
      });
    }
  }, [entite]);

  if (!entite || !ambiance) return null;

  const style: React.CSSProperties = {
    backgroundColor: ambiance.couleurFond,
    color: ambiance.couleurTexte,
    backgroundImage: ambiance.imageDataUrl ? `url(${ambiance.imageDataUrl})` : undefined,
    backgroundSize: "cover",
    minHeight: "100%",
  };

  return (
    <div className="ecran" style={style}>
      <div className="conteneur">
        <button className="bouton" style={{ marginBottom: 12 }} onClick={() => navigate("/codex")}>
          <ArrowLeft size={15} strokeWidth={1.75} />
          Codex
        </button>
        {entite.imageDataUrl && (
          <img
            src={entite.imageDataUrl}
            alt=""
            style={{ width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 12, marginBottom: 12 }}
          />
        )}
        <div className="texte-att">{labelDe(entite.type)}</div>
        <h1 style={{ fontFamily: ambiance.policeTitre, fontSize: "1.8rem", marginBottom: 16, color: ambiance.couleurAccent }}>{entite.nom}</h1>

        {positionNom && <p style={{ fontFamily: ambiance.policeCorps }}>Actuellement à {positionNom}.</p>}

        {sections.map((s) => {
          const brut = texteAuDate(entite.champs[s.cle]);
          if (!brut) return null;
          const texte = formaterPourAffichage({ typeChamp: s.typeChamp, unite: s.unite }, brut);
          if (!texte) return null;
          return (
            <div key={s.cle} style={{ marginBottom: 16, fontFamily: ambiance.policeCorps }}>
              <div style={{ opacity: 0.7, marginBottom: 4 }}>{s.nom}</div>
              <div style={{ whiteSpace: "pre-wrap" }}>{texte}</div>
            </div>
          );
        })}

        {liens.length > 0 && (
          <div style={{ marginTop: 24, fontFamily: ambiance.policeCorps }}>
            <div style={{ opacity: 0.7, marginBottom: 6 }}>Apparaît dans</div>
            {liens.map((l, i) => (
              <div key={i} style={{ marginBottom: 4 }}>
                {l.sceneTitre}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
