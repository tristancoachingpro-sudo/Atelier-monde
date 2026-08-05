import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BookMarked, Plus } from "lucide-react";
import { db } from "@/db/db";
import { ajouterEvenementJournal } from "@/lib/journal";

export default function JournalMonde() {
  const evenements = useLiveQuery(() => db.journalMonde.toArray(), []) ?? [];
  const tries = [...evenements].sort((a, b) => b.creeLe.localeCompare(a.creeLe));

  const [ouvert, setOuvert] = useState(false);
  const [date, setDate] = useState("");
  const [titre, setTitre] = useState("");
  const [texte, setTexte] = useState("");

  async function ajouter() {
    if (!titre.trim()) return;
    await ajouterEvenementJournal(date, titre, texte);
    setDate("");
    setTitre("");
    setTexte("");
    setOuvert(false);
  }

  return (
    <div style={{ marginTop: 24 }}>
      <div className="ligne-entre" style={{ marginBottom: 12 }}>
        <div className="titre-h2" style={{ margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
          <BookMarked size={14} />
          Journal du monde
        </div>
        <button className="bouton" onClick={() => setOuvert((o) => !o)}>
          <Plus size={15} />
          Événement majeur
        </button>
      </div>

      {ouvert && (
        <div className="carte-ui" style={{ marginBottom: 16 }}>
          <input className="champ" placeholder="Date (ex. An 412, saison des brumes)" value={date} onChange={(e) => setDate(e.target.value)} style={{ marginBottom: 8 }} />
          <input className="champ" placeholder="Titre de l'événement" value={titre} onChange={(e) => setTitre(e.target.value)} style={{ marginBottom: 8 }} />
          <textarea className="champ" rows={4} placeholder="Ce qu'il s'est passé…" value={texte} onChange={(e) => setTexte(e.target.value)} style={{ marginBottom: 8 }} />
          <div className="ligne-entre">
            <button className="bouton" onClick={() => setOuvert(false)}>
              Annuler
            </button>
            <button className="bouton bouton-accent" disabled={!titre.trim()} onClick={ajouter}>
              Consigner
            </button>
          </div>
        </div>
      )}

      {tries.length === 0 ? (
        <div className="texte-att">Aucun événement consigné pour l'instant.</div>
      ) : (
        <div className="journal-liste">
          {tries.map((e) => (
            <div key={e.id} className="journal-entree">
              {e.date && <div className="journal-date">{e.date}</div>}
              <div className="journal-titre">{e.titre}</div>
              {e.texte && <div className="journal-texte">{e.texte}</div>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
