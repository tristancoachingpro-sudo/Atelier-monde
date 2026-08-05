import { useRef, useCallback } from "react";

const DELAI_MS = 500;
const TOLERANCE_PX = 10;

/**
 * Déclenche une action sur appui long (tactile) ou clic droit (bureau).
 * Annule si le doigt bouge : un scroll ne doit jamais ouvrir le menu.
 */
export function useAppuiLong(onAppuiLong: () => void) {
  const timerRef = useRef<number | null>(null);
  const departRef = useRef<{ x: number; y: number } | null>(null);
  const declencheRef = useRef(false);

  const annuler = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    departRef.current = null;
  }, []);

  const demarrer = useCallback(
    (x: number, y: number) => {
      declencheRef.current = false;
      departRef.current = { x, y };
      timerRef.current = window.setTimeout(() => {
        declencheRef.current = true;
        onAppuiLong();
        annuler();
      }, DELAI_MS);
    },
    [onAppuiLong, annuler],
  );

  return {
    /** true si l'appui long vient de se déclencher : sert à annuler le clic qui suit */
    aDeclenche: () => declencheRef.current,
    handlers: {
      onTouchStart: (e: React.TouchEvent) => {
        const t = e.touches[0];
        demarrer(t.clientX, t.clientY);
      },
      onTouchMove: (e: React.TouchEvent) => {
        const depart = departRef.current;
        if (!depart) return;
        const t = e.touches[0];
        if (Math.abs(t.clientX - depart.x) > TOLERANCE_PX || Math.abs(t.clientY - depart.y) > TOLERANCE_PX) {
          annuler();
        }
      },
      onTouchEnd: annuler,
      onTouchCancel: annuler,
      onMouseDown: (e: React.MouseEvent) => {
        if (e.button !== 0) return;
        demarrer(e.clientX, e.clientY);
      },
      onMouseUp: annuler,
      onMouseLeave: annuler,
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        annuler();
        onAppuiLong();
      },
    },
  };
}
