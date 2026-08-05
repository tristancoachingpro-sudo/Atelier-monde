import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "@/db/db";
import type { Entite } from "@/types/entites";
import { estBrouillon } from "@/types/scenes";
import { creerEntiteEnLigne } from "@/lib/liens";
import { extraireLiens, resoudreLiens } from "@/lib/liensResolus";
import { normaliser } from "@/lib/normaliser";
import { texteAuDate } from "@/types/champs";
import { useTypesEntite } from "@/hooks/useTypesEntite";
import { ID_MONDE } from "@/lib/monde";
import type { TypeEntite } from "@/types/entites";

interface LienIntrouvable {
  nom: string;
  ou: string;
  sceneId?: string;
  texteId?: string;
}
interface RelationOrpheline {
  id: string;
  type: string;
  manque: "source" | "cible";
}
interface EtatOrphelin {
  id: string;
  cibleNom: string;
  raison: "archivé" | "supprimé";
}
interface LieuCasse {
  id: string;
  nom: string;
  raison: "parent introuvable" | "cycle";
}
interface GroupeDoublon {
  cle: string;
  entites: { id: string; nom: string }[];
}
interface SceneProblematique {
  id: string;
  titre: string;
  raison: "brouillon" | "sans présence";
}
interface TexteOrphelin {
  id: string;
  titre: string;
}

interface Diagnostic {
  liensIntrouvables: LienIntrouvable[];
  relationsOrphelines: RelationOrpheline[];
  etatsOrphelins: EtatOrphelin[];
  lieuxCasses: LieuCasse[];
  doublons: GroupeDoublon[];
  entitesIsolees: { id: string; nom: string }[];
  scenesProblematiques: SceneProblematique[];
  textesOrphelins: TexteOrphelin[];
  parType: { type: TypeEntite; nb: number }[];
  fichesVides: number;
  completionParType: { type: TypeEntite; pct: number }[];
}

async function calculerDiagnostic(): Promise<Diagnostic> {
  const [entites, scenes, textes, relations, etatAppliques, etatDefinitions, sectionDefs] = await Promise.all([
    db.entites.filter((e) => e.id !== ID_MONDE && !e.archive).toArray(),
    db.scenes.filter((s) => !s.archive).toArray(),
    db.textes.filter((t) => !t.archive).toArray(),
    db.relations.toArray(),
    db.etatAppliques.toArray(),
    db.etatDefinitions.toArray(),
    db.sectionDefinitions.filter((s) => !s.archive).toArray(),
  ]);
  const entitesParId = new Map(entites.map((e) => [e.id, e]));

  // 1. Liens [[...]] introuvables + 6. entités jamais reliées (les liens résolus comptent)
  const nomsVus = new Set<string>();
  const occurrences: { nom: string; ou: string; sceneId?: string; texteId?: string }[] = [];
  for (const s of scenes) {
    for (const seg of s.segments) {
      for (const nom of extraireLiens(seg.texte)) {
        nomsVus.add(nom);
        occurrences.push({ nom, ou: s.titre || "Scène sans titre", sceneId: s.id });
      }
    }
  }
  for (const t of textes) {
    for (const c of t.chapitres) {
      for (const nom of extraireLiens(c.texte)) {
        nomsVus.add(nom);
        occurrences.push({ nom, ou: t.titre, texteId: t.id });
      }
    }
  }
  const resolus = await resoudreLiens([...nomsVus]);
  const resolusParNom = new Map(resolus.map((r) => [r.nom, r]));
  const liensIntrouvables: LienIntrouvable[] = occurrences.filter(
    (o) => resolusParNom.get(o.nom)?.cible === "introuvable",
  );
  const idsReferences = new Set(resolus.filter((r) => r.cible === "entite" && r.id).map((r) => r.id!));

  // 2. Relations orphelines
  const relationsOrphelines: RelationOrpheline[] = [];
  for (const r of relations) {
    if (!entitesParId.has(r.sourceId)) relationsOrphelines.push({ id: r.id, type: r.type, manque: "source" });
    else if (!entitesParId.has(r.cibleId)) relationsOrphelines.push({ id: r.id, type: r.type, manque: "cible" });
  }

  // 3. États dont la définition a été archivée ou supprimée
  const defsParId = new Map(etatDefinitions.map((d) => [d.id, d]));
  const etatsOrphelins: EtatOrphelin[] = [];
  for (const a of etatAppliques) {
    const def = defsParId.get(a.etatDefId);
    const cible = entitesParId.get(a.cibleId);
    if (!cible) continue; // déjà couvert par la suppression en cascade
    if (!def) etatsOrphelins.push({ id: a.id, cibleNom: cible.nom, raison: "supprimé" });
    else if (def.archive) etatsOrphelins.push({ id: a.id, cibleNom: cible.nom, raison: "archivé" });
  }

  // 4. Lieux dont le parentId n'existe pas (cycles compris)
  const lieuxCasses: LieuCasse[] = [];
  for (const e of entites) {
    if (e.type !== "lieu" || !e.parentId) continue;
    const vus = new Set<string>([e.id]);
    let courantId: string | undefined = e.parentId;
    let probleme: LieuCasse["raison"] | null = null;
    while (courantId) {
      if (vus.has(courantId)) {
        probleme = "cycle";
        break;
      }
      vus.add(courantId);
      const parent: Entite | undefined = entitesParId.get(courantId) ?? (courantId === ID_MONDE ? ({ id: ID_MONDE } as Entite) : undefined);
      if (!parent) {
        probleme = "parent introuvable";
        break;
      }
      courantId = parent.id === ID_MONDE ? undefined : (parent as Entite).parentId;
    }
    if (probleme) lieuxCasses.push({ id: e.id, nom: e.nom, raison: probleme });
  }

  // 5. Doublons de noms (nom + alias, normalisés)
  const parCle = new Map<string, Set<string>>();
  for (const e of entites) {
    for (const nom of [e.nom, ...e.alias]) {
      const cle = normaliser(nom);
      if (!cle) continue;
      const set = parCle.get(cle) ?? new Set<string>();
      set.add(e.id);
      parCle.set(cle, set);
    }
  }
  const doublons: GroupeDoublon[] = [...parCle.entries()]
    .filter(([, ids]) => ids.size > 1)
    .map(([cle, ids]) => ({
      cle,
      entites: [...ids].map((id) => ({ id, nom: entitesParId.get(id)?.nom ?? "?" })),
    }));

  // 6. Entités jamais reliées à rien
  const idsAvecRelation = new Set(relations.flatMap((r) => [r.sourceId, r.cibleId]));
  const idsAvecPresence = new Set(scenes.flatMap((s) => s.segments.flatMap((seg) => seg.presences.map((p) => p.entiteId))));
  const idsAvecLieuSegment = new Set(scenes.flatMap((s) => s.segments.map((seg) => seg.lieuId).filter((x): x is string => !!x)));
  const entitesIsolees = entites
    .filter(
      (e) =>
        !idsAvecRelation.has(e.id) &&
        !idsAvecPresence.has(e.id) &&
        !idsAvecLieuSegment.has(e.id) &&
        !idsReferences.has(e.id),
    )
    .map((e) => ({ id: e.id, nom: e.nom }));

  // 7. Scènes en brouillon et scènes sans présence
  const scenesProblematiques: SceneProblematique[] = [];
  for (const s of scenes) {
    if (estBrouillon(s)) scenesProblematiques.push({ id: s.id, titre: s.titre || "Scène sans titre", raison: "brouillon" });
    else if (s.segments.every((seg) => seg.presences.length === 0)) {
      scenesProblematiques.push({ id: s.id, titre: s.titre || "Scène sans titre", raison: "sans présence" });
    }
  }

  // 8. Textes rattachés à une entité supprimée
  const textesOrphelins: TexteOrphelin[] = textes
    .filter((t) => t.entiteId && !entitesParId.has(t.entiteId))
    .map((t) => ({ id: t.id, titre: t.titre }));

  // Tableau de bord
  const parType = new Map<TypeEntite, number>();
  let fichesVides = 0;
  for (const e of entites) {
    parType.set(e.type, (parType.get(e.type) ?? 0) + 1);
    const aDuTexte = Object.values(e.champs).some((c) => c.revisions.some((r) => r.texte.trim()));
    if (!aDuTexte && !e.notesEnVrac.trim()) fichesVides++;
  }

  const completionParType: { type: TypeEntite; pct: number }[] = [];
  for (const [type, nb] of parType) {
    const sections = sectionDefs.filter((s) => s.sAppliqueA.includes(type));
    if (sections.length === 0 || nb === 0) {
      completionParType.push({ type, pct: 0 });
      continue;
    }
    const entitesDuType = entites.filter((e) => e.type === type);
    let remplis = 0;
    let total = 0;
    for (const e of entitesDuType) {
      for (const s of sections) {
        total++;
        if (texteAuDate(e.champs[s.id]).trim()) remplis++;
      }
    }
    completionParType.push({ type, pct: total > 0 ? Math.round((remplis / total) * 100) : 0 });
  }

  return {
    liensIntrouvables,
    relationsOrphelines,
    etatsOrphelins,
    lieuxCasses,
    doublons,
    entitesIsolees,
    scenesProblematiques,
    textesOrphelins,
    parType: [...parType.entries()].map(([type, nb]) => ({ type, nb })),
    fichesVides,
    completionParType,
  };
}

/** Écran de cohérence (§10) : en lecture seule, rien n'est corrigé automatiquement. Ce sont des
 * chantiers ouverts, pas des erreurs — présentés sans alarmisme. */
export default function CoherenceView() {
  const navigate = useNavigate();
  const { labelDe, ids: TOUS_TYPES } = useTypesEntite();
  const [diag, setDiag] = useState<Diagnostic | null>(null);
  const [typeACreer, setTypeACreer] = useState<{ nom: string } | null>(null);

  useEffect(() => {
    calculerDiagnostic().then(setDiag);
  }, []);

  if (!diag) return null;

  const nbEntites = diag.parType.reduce((a, b) => a + b.nb, 0);

  async function creerEntiteManquante(nom: string, type: TypeEntite) {
    await creerEntiteEnLigne(nom, type);
    setTypeACreer(null);
    calculerDiagnostic().then(setDiag);
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Cohérence</h1>
      <p className="texte-att" style={{ marginBottom: 16 }}>
        Rien ici n'est une erreur : ce sont des chantiers ouverts, pour voir d'un coup d'œil les zones
        vides ou en suspens du monde. Rien n'est corrigé automatiquement.
      </p>

      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Tableau de bord</div>
        <div className="texte-att" style={{ marginBottom: 6 }}>
          {nbEntites} entité{nbEntites > 1 ? "s" : ""} · {diag.fichesVides} fiche{diag.fichesVides > 1 ? "s" : ""}{" "}
          entièrement vide{diag.fichesVides > 1 ? "s" : ""}
        </div>
        <div className="liste-simple">
          {diag.parType.map(({ type, nb }) => {
            const completion = diag.completionParType.find((c) => c.type === type)?.pct ?? 0;
            return (
              <div key={type} className="ligne-entre">
                <span>{labelDe(type)}</span>
                <span className="texte-att">
                  {nb} · {completion}% des sections remplies
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <Section titre={`Liens introuvables (${diag.liensIntrouvables.length})`}>
        {diag.liensIntrouvables.map((l, i) => (
          <div key={i} className="carte-ui ligne-entre">
            <span
              style={{ cursor: l.sceneId || l.texteId ? "pointer" : undefined }}
              onClick={() => {
                if (l.sceneId) navigate(`/ecrire/${l.sceneId}`);
                else if (l.texteId) navigate(`/texte/${l.texteId}`);
              }}
            >
              « {l.nom} » — dans {l.ou}
            </span>
            <button className="bouton" onClick={() => setTypeACreer({ nom: l.nom })}>
              Créer cette entité
            </button>
          </div>
        ))}
      </Section>

      {typeACreer && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8 }}>Créer « {typeACreer.nom} » comme…</div>
          <div className="grille-2" style={{ marginBottom: 8 }}>
            {TOUS_TYPES.map((t) => (
              <button key={t} className="bouton" onClick={() => creerEntiteManquante(typeACreer.nom, t)}>
                {labelDe(t)}
              </button>
            ))}
          </div>
          <button className="bouton" onClick={() => setTypeACreer(null)}>
            Annuler
          </button>
        </div>
      )}

      <Section titre={`Relations orphelines (${diag.relationsOrphelines.length})`}>
        {diag.relationsOrphelines.map((r) => (
          <div key={r.id} className="carte-ui">
            {r.type} — {r.manque === "source" ? "source" : "cible"} introuvable
          </div>
        ))}
      </Section>

      <Section titre={`États sans définition valide (${diag.etatsOrphelins.length})`}>
        {diag.etatsOrphelins.map((e) => (
          <div key={e.id} className="carte-ui">
            Sur {e.cibleNom} — définition {e.raison}
          </div>
        ))}
      </Section>

      <Section titre={`Lieux au parent introuvable (${diag.lieuxCasses.length})`}>
        {diag.lieuxCasses.map((l) => (
          <div key={l.id} className="carte-ui ligne-entre" style={{ cursor: "pointer" }} onClick={() => navigate(`/fiche/${l.id}`)}>
            <span>{l.nom}</span>
            <span className="texte-att">{l.raison}</span>
          </div>
        ))}
      </Section>

      <Section titre={`Doublons de nom (${diag.doublons.length})`}>
        {diag.doublons.map((g) => (
          <div key={g.cle} className="carte-ui">
            {g.entites.map((e, i) => (
              <span key={e.id}>
                {i > 0 && " · "}
                <span style={{ cursor: "pointer", textDecoration: "underline" }} onClick={() => navigate(`/fiche/${e.id}`)}>
                  {e.nom}
                </span>
              </span>
            ))}
          </div>
        ))}
      </Section>

      <Section titre={`Entités jamais reliées à rien (${diag.entitesIsolees.length})`}>
        {diag.entitesIsolees.map((e) => (
          <div key={e.id} className="carte-ui" style={{ cursor: "pointer" }} onClick={() => navigate(`/fiche/${e.id}`)}>
            {e.nom}
          </div>
        ))}
      </Section>

      <Section titre={`Scènes en suspens (${diag.scenesProblematiques.length})`}>
        {diag.scenesProblematiques.map((s) => (
          <div
            key={`${s.id}-${s.raison}`}
            className="carte-ui ligne-entre"
            style={{ cursor: "pointer" }}
            onClick={() => navigate(`/ecrire/${s.id}`)}
          >
            <span>{s.titre}</span>
            <span className="texte-att">{s.raison}</span>
          </div>
        ))}
      </Section>

      <Section titre={`Textes rattachés à une entité supprimée (${diag.textesOrphelins.length})`}>
        {diag.textesOrphelins.map((t) => (
          <div key={t.id} className="carte-ui" style={{ cursor: "pointer" }} onClick={() => navigate(`/texte/${t.id}`)}>
            {t.titre}
          </div>
        ))}
      </Section>
    </div>
  );
}

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  const vide = Array.isArray(children) ? children.length === 0 : !children;
  return (
    <div style={{ marginBottom: 16 }}>
      <div className="titre-h2">{titre}</div>
      {vide ? <div className="texte-att">Rien à signaler.</div> : <div className="liste-simple">{children}</div>}
    </div>
  );
}
