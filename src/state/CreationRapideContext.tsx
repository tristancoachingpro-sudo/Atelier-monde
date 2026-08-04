import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { TypeEntite } from "@/types/entites";

interface CreationRapideContextValue {
  ouverte: boolean;
  typeSuggere?: TypeEntite;
  ouvrirCreation: (typeSuggere?: TypeEntite) => void;
  fermerCreation: () => void;
}

const Ctx = createContext<CreationRapideContextValue | null>(null);

export function CreationRapideProvider({ children }: { children: ReactNode }) {
  const [ouverte, setOuverte] = useState(false);
  const [typeSuggere, setTypeSuggere] = useState<TypeEntite | undefined>();

  const ouvrirCreation = useCallback((t?: TypeEntite) => {
    setTypeSuggere(t);
    setOuverte(true);
  }, []);
  const fermerCreation = useCallback(() => setOuverte(false), []);

  const value = useMemo(
    () => ({ ouverte, typeSuggere, ouvrirCreation, fermerCreation }),
    [ouverte, typeSuggere, ouvrirCreation, fermerCreation],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCreationRapide(): CreationRapideContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCreationRapide doit être utilisé dans CreationRapideProvider");
  return ctx;
}
