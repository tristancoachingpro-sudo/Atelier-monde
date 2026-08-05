import { db, SCHEMA_VERSION } from "@/db/db";

/** Tables jamais incluses dans un export : on ne sauvegarde pas les sauvegardes dans une sauvegarde. */
const TABLES_EXCLUES = new Set(["backups"]);

function tablesExportables() {
  return db.tables.filter((t) => !TABLES_EXCLUES.has(t.name));
}

export interface ExportData {
  schemaVersion: number;
  exporteLe: string;
  tables: Record<string, unknown[]>;
}

/** Ancien format (avant la table `journalMonde`) : les tables étaient des clés à la racine. */
type ExportDataAncienFormat = Record<string, unknown>;

export interface ResultatImport {
  /** Tables présentes dans le fichier mais inconnues de la base actuelle : ignorées sans planter. */
  tablesInconnues: string[];
  /** Nombre d'enregistrements restaurés par table connue. */
  comptesParTable: Record<string, number>;
}

/** Parcourt dynamiquement `db.tables` : toute table future (nouvelle migration) est incluse
 * automatiquement, sans liste à maintenir à la main. */
export async function exporterTout(): Promise<ExportData> {
  const tables = tablesExportables();
  const contenus = await Promise.all(tables.map((t) => t.toArray()));
  const donnees: Record<string, unknown[]> = {};
  tables.forEach((t, i) => {
    donnees[t.name] = contenus[i];
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    exporteLe: new Date().toISOString(),
    tables: donnees,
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

/** Remplace intégralement les données locales par celles importées, table par table.
 * Accepte le nouveau format (`{ tables: {...} }`) et l'ancien (clés de table à la racine),
 * pour que les fichiers déjà exportés par l'utilisateur restent importables. */
export async function importerTout(data: ExportData | ExportDataAncienFormat): Promise<ResultatImport> {
  if (typeof (data as ExportData).schemaVersion !== "number") {
    throw new Error("Fichier invalide : schema_version manquant.");
  }

  const donneesParTable: Record<string, unknown[]> =
    "tables" in data && data.tables && typeof data.tables === "object"
      ? (data.tables as Record<string, unknown[]>)
      : (Object.fromEntries(
          Object.entries(data as ExportDataAncienFormat).filter(([, valeur]) => Array.isArray(valeur)),
        ) as Record<string, unknown[]>);

  const tables = tablesExportables();
  const nomsConnus = new Set(tables.map((t) => t.name));
  const tablesInconnues = Object.keys(donneesParTable).filter(
    (nom) => !nomsConnus.has(nom) && !TABLES_EXCLUES.has(nom),
  );

  const comptesParTable: Record<string, number> = {};

  await db.transaction("rw", tables, async () => {
    for (const table of tables) {
      const lignes = donneesParTable[table.name];
      await table.clear();
      if (Array.isArray(lignes) && lignes.length > 0) {
        await table.bulkAdd(lignes as never[]);
      }
      comptesParTable[table.name] = Array.isArray(lignes) ? lignes.length : 0;
    }
  });

  return { tablesInconnues, comptesParTable };
}
