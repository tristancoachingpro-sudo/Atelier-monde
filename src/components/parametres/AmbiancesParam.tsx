import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";
import { AMBIANCE_DEFAUT } from "@/types/ambiances";

export default function AmbiancesParam() {
  const ambiances = useLiveQuery(() => db.ambiances.toArray(), []) ?? [];
  const [creation, setCreation] = useState(false);

  return (
    <div className="ecran conteneur">
      <h1 className="titre-h1">Ambiances</h1>
      <button className="bouton bouton-accent" style={{ marginBottom: 16 }} onClick={() => setCreation(true)}>
        + Nouvelle ambiance
      </button>
      {creation && <EditeurAmbiance onFermer={() => setCreation(false)} />}
      <div className="liste-simple">
        {ambiances.map((a) => (
          <EditeurAmbiance key={a.id} id={a.id} />
        ))}
      </div>
    </div>
  );
}

function EditeurAmbiance({ id, onFermer }: { id?: string; onFermer?: () => void }) {
  const existante = useLiveQuery(() => (id ? db.ambiances.get(id) : undefined), [id]);
  const base = existante ?? AMBIANCE_DEFAUT;
  const [nom, setNom] = useState(base.nom);
  const [couleurFond, setCouleurFond] = useState(base.couleurFond);
  const [couleurTexte, setCouleurTexte] = useState(base.couleurTexte);
  const [couleurAccent, setCouleurAccent] = useState(base.couleurAccent);
  const [policeTitre, setPoliceTitre] = useState(base.policeTitre);
  const [policeCorps, setPoliceCorps] = useState(base.policeCorps);
  const [imageDataUrl, setImageDataUrl] = useState(base.imageDataUrl);
  const [ouvert, setOuvert] = useState(!id);

  function surImage(e: React.ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    if (!fichier) return;
    const reader = new FileReader();
    reader.onload = () => setImageDataUrl(reader.result as string);
    reader.readAsDataURL(fichier);
  }

  async function sauvegarder() {
    const data = { nom, couleurFond, couleurTexte, couleurAccent, policeTitre, policeCorps, imageDataUrl };
    if (id) {
      await db.ambiances.update(id, data);
      setOuvert(false);
    } else {
      await db.ambiances.add({ id: genId(), ...data, creeLe: maintenant() });
      onFermer?.();
    }
  }

  if (id && !ouvert) {
    return (
      <div className="carte-ui ligne-entre" onClick={() => setOuvert(true)} style={{ cursor: "pointer" }}>
        <span>{nom}</span>
        <span style={{ width: 20, height: 20, borderRadius: 4, background: couleurAccent, display: "inline-block" }} />
      </div>
    );
  }

  return (
    <div className="carte-ui">
      <input className="champ" placeholder="Nom" value={nom} onChange={(e) => setNom(e.target.value)} style={{ marginBottom: 8 }} />
      <div className="grille-2" style={{ marginBottom: 8 }}>
        <label>
          <div className="texte-att">Fond</div>
          <input type="color" value={couleurFond} onChange={(e) => setCouleurFond(e.target.value)} style={{ width: "100%" }} />
        </label>
        <label>
          <div className="texte-att">Texte</div>
          <input type="color" value={couleurTexte} onChange={(e) => setCouleurTexte(e.target.value)} style={{ width: "100%" }} />
        </label>
      </div>
      <label>
        <div className="texte-att">Accent</div>
        <input type="color" value={couleurAccent} onChange={(e) => setCouleurAccent(e.target.value)} style={{ width: "100%", marginBottom: 8 }} />
      </label>
      <input className="champ" placeholder="Police des titres (CSS)" value={policeTitre} onChange={(e) => setPoliceTitre(e.target.value)} style={{ marginBottom: 8 }} />
      <input className="champ" placeholder="Police du corps (CSS)" value={policeCorps} onChange={(e) => setPoliceCorps(e.target.value)} style={{ marginBottom: 8 }} />
      <input type="file" accept="image/*" onChange={surImage} style={{ marginBottom: 8 }} />
      {imageDataUrl && <img src={imageDataUrl} alt="" style={{ width: "100%", borderRadius: 8, marginBottom: 8 }} />}
      <div className="ligne-entre">
        {id ? <span /> : <button className="bouton" onClick={onFermer}>Annuler</button>}
        <button className="bouton bouton-accent" disabled={!nom.trim()} onClick={sauvegarder}>
          Enregistrer
        </button>
      </div>
    </div>
  );
}
