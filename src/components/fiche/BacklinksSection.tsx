import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { backlinksPour, type Backlink } from "@/lib/scenes";

export default function BacklinksSection({ entiteId }: { entiteId: string }) {
  const [liens, setLiens] = useState<Backlink[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    backlinksPour(entiteId).then(setLiens);
  }, [entiteId]);

  if (liens.length === 0) return null;

  const presents = liens.filter((l) => l.role === "present");
  const mentionnes = liens.filter((l) => l.role === "mentionne");

  return (
    <div className="carte-ui" style={{ marginBottom: 16 }}>
      <div className="titre-h2">Apparaît dans…</div>
      {presents.length > 0 && (
        <>
          <div className="texte-att">Présent</div>
          <div className="liste-simple" style={{ marginBottom: 10 }}>
            {presents.map((l, i) => (
              <div key={i} className="pastille" style={{ cursor: "pointer" }} onClick={() => navigate(`/ecrire/${l.sceneId}`)}>
                {l.sceneTitre}
              </div>
            ))}
          </div>
        </>
      )}
      {mentionnes.length > 0 && (
        <>
          <div className="texte-att">Mentionné</div>
          <div className="liste-simple">
            {mentionnes.map((l, i) => (
              <div key={i} className="pastille" style={{ cursor: "pointer" }} onClick={() => navigate(`/ecrire/${l.sceneId}`)}>
                {l.sceneTitre}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
