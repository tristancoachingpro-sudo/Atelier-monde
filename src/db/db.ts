import Dexie, { type EntityTable } from "dexie";
import type { Entite } from "@/types/entites";
import type { Scene, Arc } from "@/types/scenes";
import type { StatDefinition } from "@/types/stats";
import type { EtatDefinition, EtatApplique } from "@/types/etats";
import type { Relation, TypeRelationDefinition } from "@/types/relations";
import type { Calendrier } from "@/types/calendrier";
import type { Ambiance } from "@/types/ambiances";
import type { ModeleRoue, RoueNommee } from "@/types/roue";
import type { PointDeSync } from "@/types/sync";
import type { Univers } from "@/types/univers";
import type { AvertissementIgnore } from "@/types/avertissements";
import type { SectionDefinition } from "@/types/sections";
import type { TypeDefinition } from "@/types/typesEntite";
import type { Texte } from "@/types/textes";
import type { EvenementJournal } from "@/types/journal";

export const SCHEMA_VERSION = 5;

export interface BackupMeta {
  id: string;
  creeLe: string;
  donnees: string; // JSON complet, format identique à l'export
}

class AtelierDB extends Dexie {
  entites!: EntityTable<Entite, "id">;
  scenes!: EntityTable<Scene, "id">;
  arcs!: EntityTable<Arc, "id">;
  statDefinitions!: EntityTable<StatDefinition, "id">;
  etatDefinitions!: EntityTable<EtatDefinition, "id">;
  etatAppliques!: EntityTable<EtatApplique, "id">;
  relations!: EntityTable<Relation, "id">;
  calendriers!: EntityTable<Calendrier, "id">;
  ambiances!: EntityTable<Ambiance, "id">;
  modelesRoue!: EntityTable<ModeleRoue, "id">;
  rouesNommees!: EntityTable<RoueNommee, "id">;
  pointsDeSync!: EntityTable<PointDeSync, "id">;
  univers!: EntityTable<Univers, "id">;
  avertissementsIgnores!: EntityTable<AvertissementIgnore, "cle">;
  backups!: EntityTable<BackupMeta, "id">;
  sectionDefinitions!: EntityTable<SectionDefinition, "id">;
  typeDefinitions!: EntityTable<TypeDefinition, "id">;
  textes!: EntityTable<Texte, "id">;
  journalMonde!: EntityTable<EvenementJournal, "id">;
  typeRelationDefinitions!: EntityTable<TypeRelationDefinition, "id">;

  constructor() {
    super("atelier-de-monde");
    this.version(1).stores({
      entites: "id, type, parentId, origineId, archive, nom",
      scenes: "id, arcId, archive, titre",
      arcs: "id, archive, statut",
      statDefinitions: "id, archive, nom",
      etatDefinitions: "id, archive, nom",
      etatAppliques: "id, etatDefId, cibleId, sceneId, actif",
      relations: "id, sourceId, cibleId, type",
      calendriers: "id, planeteId",
      ambiances: "id, nom",
      modelesRoue: "id, nom",
      rouesNommees: "id, nom",
      pointsDeSync: "id, horlogeA, horlogeB, sceneId, entiteId",
      univers: "id",
      avertissementsIgnores: "cle",
      backups: "id, creeLe",
    });

    this.version(2).stores({
      sectionDefinitions: "id, archive, ordre",
    });

    this.version(3).stores({
      typeDefinitions: "id, archive, ordre",
      textes: "id, entiteId, categorie, archive, titre",
    });

    this.version(4).stores({
      journalMonde: "id, creeLe",
    });

    // Champs optionnels ajoutés aux interfaces existantes (tags, typeChamp, imageDataUrl…) ne
    // nécessitent pas d'upgrade function ; seuls l'index multi-entrée sur les tags et la nouvelle
    // table typeRelationDefinitions le justifient ici.
    this.version(5).stores({
      entites: "id, type, parentId, origineId, archive, nom, *tags",
      typeRelationDefinitions: "id, archive",
    });
  }
}

export const db = new AtelierDB();

export async function assurerUnivers(): Promise<Univers> {
  const existant = await db.univers.get("univers");
  if (existant) return existant;
  const { universParDefaut } = await import("@/types/univers");
  const u = universParDefaut();
  await db.univers.put(u);
  return u;
}

let amorcageTypes: Promise<void> | null = null;

/** Crée les types d'entités livrés par défaut, une seule fois.
 * Leurs identifiants reprennent ceux de la version précédente, pour que les entités déjà
 * créées gardent leur type sans migration de données. */
export async function assurerTypesInitiaux(): Promise<void> {
  if (amorcageTypes) return amorcageTypes;

  amorcageTypes = (async () => {
    const { TYPES_INITIAUX } = await import("@/types/typesEntite");
    await db.transaction("rw", db.typeDefinitions, async () => {
      const nb = await db.typeDefinitions.count();
      if (nb > 0) return;

      const now = new Date().toISOString();
      await db.typeDefinitions.bulkAdd(
        TYPES_INITIAUX.map((t, i) => ({
          id: t.id,
          nom: t.nom,
          symbole: t.symbole,
          systeme: t.systeme ?? false,
          ordre: i,
          archive: false,
          creeLe: now,
          modifieLe: now,
        })),
      );
    });
  })();

  return amorcageTypes;
}

let amorcageMonde: Promise<void> | null = null;

/** Crée l'entité fixe "Eirval", une seule fois : elle porte le calendrier partagé et sert de
 * racine implicite à tous les lieux. Jamais affichée hors de l'onglet Eirval. */
export async function assurerEntiteMonde(): Promise<void> {
  if (amorcageMonde) return amorcageMonde;

  amorcageMonde = (async () => {
    const { ID_MONDE } = await import("@/lib/monde");
    const existante = await db.entites.get(ID_MONDE);
    if (existante) return;

    const now = new Date().toISOString();
    await db.entites.add({
      id: ID_MONDE,
      type: "lieu",
      nom: "Eirval",
      alias: [],
      champs: {},
      stats: {},
      notesEnVrac: "",
      archive: false,
      creeLe: now,
      modifieLe: now,
    });
  })();

  return amorcageMonde;
}

let amorcageSections: Promise<void> | null = null;

/** Crée les sections de fiche livrées par défaut, une seule fois.
 * Elles sont ensuite entièrement modifiables et supprimables par l'utilisateur.
 *
 * Le test « existe déjà ? » et l'écriture sont dans une même transaction : sans ça, deux appels
 * concurrents (StrictMode monte les effets deux fois) liraient tous les deux un compte nul et
 * créeraient chacun le jeu complet, d'où des sections en double sur chaque fiche. */
export async function assurerSectionsInitiales(): Promise<void> {
  if (amorcageSections) return amorcageSections;

  amorcageSections = (async () => {
    const { SECTIONS_INITIALES } = await import("@/types/sections");
    await db.transaction("rw", db.sectionDefinitions, async () => {
      const nb = await db.sectionDefinitions.count();
      if (nb > 0) return;

      const now = new Date().toISOString();
      await db.sectionDefinitions.bulkAdd(
        SECTIONS_INITIALES.map((s, i) => ({
          id: crypto.randomUUID(),
          nom: s.nom,
          sAppliqueA: s.sAppliqueA,
          ordre: i,
          repliable: s.repliable ?? false,
          archive: false,
          creeLe: now,
          modifieLe: now,
        })),
      );
    });
  })();

  return amorcageSections;
}
