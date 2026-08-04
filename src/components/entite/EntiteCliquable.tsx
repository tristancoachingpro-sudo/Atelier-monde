import { useState, type ReactNode } from "react";
import type { Entite } from "@/types/entites";
import { useAppuiLong } from "@/hooks/useAppuiLong";
import MenuEntite from "./MenuEntite";

interface Props {
  entite: Entite;
  onClic?: () => void;
  onSupprimee?: () => void;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}

/**
 * Enveloppe une entité affichée dans une liste : clic = action normale,
 * appui long (ou clic droit) = menu modifier / archiver / supprimer.
 */
export default function EntiteCliquable({
  entite,
  onClic,
  onSupprimee,
  className,
  style,
  children,
}: Props) {
  const [menuOuvert, setMenuOuvert] = useState(false);
  const { handlers, aDeclenche } = useAppuiLong(() => setMenuOuvert(true));

  return (
    <>
      <div
        className={className}
        style={{ ...style, WebkitTouchCallout: "none", userSelect: "none" }}
        {...handlers}
        onClick={() => {
          if (aDeclenche()) return; // l'appui long vient d'ouvrir le menu
          onClic?.();
        }}
      >
        {children}
      </div>
      {menuOuvert && (
        <MenuEntite entite={entite} onFermer={() => setMenuOuvert(false)} onSupprimee={onSupprimee} />
      )}
    </>
  );
}
