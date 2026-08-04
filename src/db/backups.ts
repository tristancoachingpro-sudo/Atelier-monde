import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import { exporterTout, importerTout } from "@/db/exportImport";

const ROTATION_MAX = 30;

/** Snapshot quotidien local, rotation ~30 (§11). N'écrase pas s'il en existe déjà un pour aujourd'hui. */
export async function snapshotQuotidienSiNecessaire(): Promise<void> {
  const aujourdHui = new Date().toISOString().slice(0, 10);
  const existants = await db.backups.orderBy("creeLe").toArray();
  const dejaFaitAujourdhui = existants.some((b) => b.creeLe.slice(0, 10) === aujourdHui);
  if (dejaFaitAujourdhui) return;

  const data = await exporterTout();
  await db.backups.add({ id: genId(), creeLe: maintenant(), donnees: JSON.stringify(data) });

  const tous = await db.backups.orderBy("creeLe").toArray();
  if (tous.length > ROTATION_MAX) {
    const aSupprimer = tous.slice(0, tous.length - ROTATION_MAX);
    await db.backups.bulkDelete(aSupprimer.map((b) => b.id));
  }
}

export async function listerBackups() {
  return db.backups.orderBy("creeLe").reverse().toArray();
}

export async function restaurerBackup(id: string): Promise<void> {
  const b = await db.backups.get(id);
  if (!b) throw new Error("Backup introuvable");
  const data = JSON.parse(b.donnees);
  await importerTout(data);
}

export async function telechargerBackup(id: string): Promise<void> {
  const b = await db.backups.get(id);
  if (!b) throw new Error("Backup introuvable");
  const blob = new Blob([b.donnees], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `atelier-de-monde-backup-${b.creeLe.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Rappel discret si aucun export manuel depuis longtemps. */
export async function fautIlRappelerExport(): Promise<boolean> {
  const u = await db.univers.get("univers");
  if (!u?.dernierExportLe) return true;
  const jours = (Date.now() - new Date(u.dernierExportLe).getTime()) / 86_400_000;
  return jours > 14;
}
