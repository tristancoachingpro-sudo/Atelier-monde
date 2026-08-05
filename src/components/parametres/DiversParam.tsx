import { useLiveQuery } from "dexie-react-hooks";
import { Download } from "lucide-react";
import { db } from "@/db/db";
import { telechargerExport, importerTout } from "@/db/exportImport";
import { listerBackups, restaurerBackup, telechargerBackup } from "@/db/backups";
import { useState, useRef, useEffect } from "react";

export default function DiversParam() {
  const univers = useLiveQuery(() => db.univers.get("univers"), []);
  const [backups, setBackups] = useState<Awaited<ReturnType<typeof listerBackups>>>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    listerBackups().then(setBackups);
  }, []);

  if (!univers) return null;

  async function importerFichier(e: React.ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    if (!fichier) return;
    const texte = await fichier.text();
    try {
      await importerTout(JSON.parse(texte));
      setMessage("Import réussi.");
    } catch (err) {
      setMessage(`Échec de l'import : ${(err as Error).message}`);
    }
  }

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Physique · Thème · Export/Import</h1>

      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Physique relativiste</div>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={univers.physiqueRelativiste}
            onChange={(e) => db.univers.update("univers", { physiqueRelativiste: e.target.checked })}
          />
          Annoter les voyages du double vieillissement
        </label>
      </div>

      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Thème</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="bouton"
            style={univers.theme === "sombre" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => db.univers.update("univers", { theme: "sombre" })}
          >
            Sombre
          </button>
          <button
            className="bouton"
            style={univers.theme === "clair" ? { borderColor: "var(--accent)", color: "var(--accent)" } : undefined}
            onClick={() => db.univers.update("univers", { theme: "clair" })}
          >
            Clair
          </button>
        </div>
      </div>

      <div className="carte-ui" style={{ marginBottom: 16 }}>
        <div className="titre-h2">Export / Import</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <button className="bouton bouton-accent" onClick={() => telechargerExport()}>
            Exporter (JSON)
          </button>
          <button className="bouton" onClick={() => fileRef.current?.click()}>
            Importer
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={importerFichier} />
        </div>
        {message && <div className="texte-att">{message}</div>}
      </div>

      <div className="carte-ui">
        <div className="titre-h2">Backups automatiques</div>
        <div className="texte-att" style={{ marginBottom: 8 }}>
          Snapshot quotidien local, rotation ~30.
        </div>
        <div className="liste-simple">
          {backups.length === 0 && <div className="texte-att">Aucun backup pour l'instant.</div>}
          {backups.map((b) => (
            <div key={b.id} className="ligne-entre">
              <span>{new Date(b.creeLe).toLocaleString("fr-FR")}</span>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="bouton" onClick={() => telechargerBackup(b.id)} aria-label="Télécharger">
                  <Download size={15} strokeWidth={1.75} />
                </button>
                <button
                  className="bouton"
                  onClick={async () => {
                    if (confirm("Restaurer ce backup remplacera toutes les données actuelles. Continuer ?")) {
                      await restaurerBackup(b.id);
                      setMessage("Backup restauré.");
                    }
                  }}
                >
                  Restaurer
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
