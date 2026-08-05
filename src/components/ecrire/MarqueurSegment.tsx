import { useState, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { MapPin } from "lucide-react";
import { db } from "@/db/db";
import type { DateJeu } from "@/types/temps";
import { calendrierDeLieu, formaterDate } from "@/lib/calendrier";
import type { Calendrier } from "@/types/calendrier";
import SelecteurLieuDate from "./SelecteurLieuDate";

interface Props {
  lieuId?: string;
  date?: DateJeu;
  onChange: (lieuId: string, date: DateJeu) => void;
  ouvrirParDefaut?: boolean;
}

export default function MarqueurSegment({ lieuId, date, onChange, ouvrirParDefaut }: Props) {
  const [edition, setEdition] = useState(!!ouvrirParDefaut);
  const [cal, setCal] = useState<Calendrier | undefined>();
  const lieu = useLiveQuery(() => (lieuId ? db.entites.get(lieuId) : undefined), [lieuId]);

  useEffect(() => {
    if (lieuId) calendrierDeLieu(lieuId).then(setCal);
  }, [lieuId]);

  if (edition) {
    return (
      <SelecteurLieuDate
        lieuId={lieuId}
        date={date}
        onValider={(l, d) => {
          onChange(l, d);
          setEdition(false);
        }}
        onAnnuler={() => setEdition(false)}
      />
    );
  }

  return (
    <div
      onClick={() => setEdition(true)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 4px",
        color: "var(--accent)",
        fontSize: "0.85rem",
        cursor: "pointer",
        borderTop: "1px dashed var(--bordure)",
        marginTop: 12,
      }}
    >
      <MapPin size={14} strokeWidth={1.75} />
      {lieuId && date ? (
        <span>
          {lieu?.nom ?? "…"} — {formaterDate(cal, date)}
        </span>
      ) : (
        <span style={{ color: "var(--rouge)" }}>Lieu et date à préciser (brouillon)</span>
      )}
    </div>
  );
}
