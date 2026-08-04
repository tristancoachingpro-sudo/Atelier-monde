import Dexie, { type EntityTable } from "dexie";
import type { Entite } from "@/types/entites";
import type { Scene, Arc } from "@/types/scenes";
import type { StatDefinition } from "@/types/stats";
import type { EtatDefinition, EtatApplique } from "@/types/etats";
import type { Relation } from "@/types/relations";
import type { Calendrier } from "@/types/calendrier";
import type { Ambiance } from "@/types/ambiances";
import type { ModeleRoue, RoueNommee } from "@/types/roue";
import type { PointDeSync } from "@/types/sync";
import type { Univers } from "@/types/univers";
import type { AvertissementIgnore } from "@/types/avertissements";
import type { SectionDefinition } from "@/types/sections";

export const SCHEMA_VERSION = 2;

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
