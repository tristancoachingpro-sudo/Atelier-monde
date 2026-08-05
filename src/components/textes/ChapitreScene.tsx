import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { MapPin } from "lucide-react";
import { db } from "@/db/db";
import { calendrierDeLieu, formaterDate } from "@/lib/calendrier";
import type { Scene } from "@/types/scenes";

interface EnTeteSegment {
  ordre: number;
  lieu: string;
  date: string;
  texte: string;
}

/** Rend une scène existante en lecture, au fil de l'histoire. L'édition reste dans l'écran Écrire :
 * une scène n'a qu'un seul endroit où elle se modifie, pour éviter deux vérités. */
export default function ChapitreScene({ sceneId }: { sceneId: string }) {
  const navigate = useNavigate();
  const scene = useLiveQuery<Scene | undefined>(
    () => db.scenes.get(sceneId),
    [sceneId],
  );
  const [segments, setSegments] = useState<EnTeteSegment[]>([]);

  useEffect(() => {
    if (!scene) return;
    (async () => {
      const res: EnTeteSegment[] = [];
      for (const seg of scene.segments) {
        let lieu = "";
        let date = "";
        if (seg.lieuId) {
          const l = await db.entites.get(seg.lieuId);
          lieu = l?.nom ?? "";
          if (seg.date) {
            const cal = await calendrierDeLieu(seg.lieuId);
            date = formaterDate(cal, seg.date);
          }
        }
        res.push({ ordre: seg.ordre, lieu, date, texte: seg.texte });
      }
      setSegments(res);
    })();
  }, [scene]);

  if (!scene) {
    return (
      <div className="carte-ui texte-att">
        Cette scène n'existe plus. Retire ce chapitre ou remplace-le.
      </div>
    );
  }

  return (
    <div>
      <div className="carte-ui ligne-entre" style={{ marginBottom: 12 }}>
        <div>
          <div className="texte-att">Scène reprise</div>
          <div style={{ fontFamily: "var(--police-titre)" }}>{scene.titre || "Sans titre"}</div>
        </div>
        <button className="bouton" onClick={() => navigate(`/ecrire/${scene.id}`)}>
          Modifier
        </button>
      </div>

      {segments.map((s) => (
        <div key={s.ordre} style={{ marginBottom: 16 }}>
          {(s.lieu || s.date) && (
            <div style={{ color: "var(--accent)", fontSize: "0.85rem", marginBottom: 6, display: "flex", alignItems: "center", gap: 5 }}>
              <MapPin size={13} strokeWidth={1.75} />
              {s.lieu}
              {s.date && ` — ${s.date}`}
            </div>
          )}
          <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
            {s.texte || <span className="texte-att">— segment vide —</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
