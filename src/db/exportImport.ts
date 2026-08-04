import { db, SCHEMA_VERSION } from "@/db/db";

export interface ExportData {
  schemaVersion: number;
  exporteLe: string;
  entites: unknown[];
  scenes: unknown[];
  arcs: unknown[];
  statDefinitions: unknown[];
  etatDefinitions: unknown[];
  etatAppliques: unknown[];
  relations: unknown[];
  calendriers: unknown[];
  ambiances: unknown[];
  modelesRoue: unknown[];
  rouesNommees: unknown[];
  pointsDeSync: unknown[];
  univers: unknown[];
  avertissementsIgnores: unknown[];
  sectionDefinitions: unknown[];
  typeDefinitions: unknown[];
  textes: unknown[];
}

export async function exporterTout(): Promise<ExportData> {
  const [
    entites,
    scenes,
    arcs,
    statDefinitions,
    etatDefinitions,
    etatAppliques,
    relations,
    calendriers,
    ambiances,
    modelesRoue,
    rouesNommees,
    pointsDeSync,
    univers,
    avertissementsIgnores,
    sectionDefinitions,
    typeDefinitions,
    textes,
  ] = await Promise.all([
    db.entites.toArray(),
    db.scenes.toArray(),
    db.arcs.toArray(),
    db.statDefinitions.toArray(),
    db.etatDefinitions.toArray(),
    db.etatAppliques.toArray(),
    db.relations.toArray(),
    db.calendriers.toArray(),
    db.ambiances.toArray(),
    db.modelesRoue.toArray(),
    db.rouesNommees.toArray(),
    db.pointsDeSync.toArray(),
    db.univers.toArray(),
    db.avertissementsIgnores.toArray(),
    db.sectionDefinitions.toArray(),
    db.typeDefinitions.toArray(),
    db.textes.toArray(),
  ]);

  return {
    schemaVersion: SCHEMA_VERSION,
    exporteLe: new Date().toISOString(),
    entites,
    scenes,
    arcs,
    statDefinitions,
    etatDefinitions,
    etatAppliques,
    relations,
    calendriers,
    ambiances,
    modelesRoue,
    rouesNommees,
    pointsDeSync,
    univers,
    avertissementsIgnores,
    sectionDefinitions,
    typeDefinitions,
    textes,
  };
}

export async function telechargerExport(): Promise<void> {
  const data = await exporterTout();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const horodatage = new Date().toISOString().replace(/[:.]/g, "-");
  a.href = url;
  a.download = `atelier-de-monde-${horodatage}.json`;
  a.click();
  URL.revokeObjectURL(url);

  await db.univers.update("univers", { dernierExportLe: new Date().toISOString() });
}

/** Remplace intégralement les données locales par celles importées. */
export async function importerTout(data: ExportData): Promise<void> {
  if (typeof data.schemaVersion !== "number") {
    throw new Error("Fichier invalide : schema_version manquant.");
  }
  await db.transaction(
    "rw",
    [
      db.entites,
      db.scenes,
      db.arcs,
      db.statDefinitions,
      db.etatDefinitions,
      db.etatAppliques,
      db.relations,
      db.calendriers,
      db.ambiances,
      db.modelesRoue,
      db.rouesNommees,
      db.pointsDeSync,
      db.univers,
      db.avertissementsIgnores,
      db.sectionDefinitions,
      db.typeDefinitions,
      db.textes,
    ],
    async () => {
      await Promise.all([
        db.entites.clear(),
        db.scenes.clear(),
        db.arcs.clear(),
        db.statDefinitions.clear(),
        db.etatDefinitions.clear(),
        db.etatAppliques.clear(),
        db.relations.clear(),
        db.calendriers.clear(),
        db.ambiances.clear(),
        db.modelesRoue.clear(),
        db.rouesNommees.clear(),
        db.pointsDeSync.clear(),
        db.univers.clear(),
        db.avertissementsIgnores.clear(),
        db.sectionDefinitions.clear(),
        db.typeDefinitions.clear(),
        db.textes.clear(),
      ]);
      await Promise.all([
        db.entites.bulkAdd(data.entites as never[]),
        db.scenes.bulkAdd(data.scenes as never[]),
        db.arcs.bulkAdd(data.arcs as never[]),
        db.statDefinitions.bulkAdd(data.statDefinitions as never[]),
        db.etatDefinitions.bulkAdd(data.etatDefinitions as never[]),
        db.etatAppliques.bulkAdd(data.etatAppliques as never[]),
        db.relations.bulkAdd(data.relations as never[]),
        db.calendriers.bulkAdd(data.calendriers as never[]),
        db.ambiances.bulkAdd(data.ambiances as never[]),
        db.modelesRoue.bulkAdd(data.modelesRoue as never[]),
        db.rouesNommees.bulkAdd(data.rouesNommees as never[]),
        db.pointsDeSync.bulkAdd(data.pointsDeSync as never[]),
        db.univers.bulkAdd(data.univers as never[]),
        db.avertissementsIgnores.bulkAdd(data.avertissementsIgnores as never[]),
        db.sectionDefinitions.bulkAdd((data.sectionDefinitions ?? []) as never[]),
        db.typeDefinitions.bulkAdd((data.typeDefinitions ?? []) as never[]),
        db.textes.bulkAdd((data.textes ?? []) as never[]),
      ]);
    },
  );
}
