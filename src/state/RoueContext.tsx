import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export interface OuvertureRoueOptions {
  entiteIds?: string[];
  statId?: string;
}

interface RoueContextValue {
  ouverte: boolean;
  options: OuvertureRoueOptions | null;
  ouvrirRoue: (options?: OuvertureRoueOptions) => void;
  fermerRoue: () => void;
}

const RoueContext = createContext<RoueContextValue | null>(null);

export function RoueProvider({ children }: { children: ReactNode }) {
  const [ouverte, setOuverte] = useState(false);
  const [options, setOptions] = useState<OuvertureRoueOptions | null>(null);

  const ouvrirRoue = useCallback((opts?: OuvertureRoueOptions) => {
    setOptions(opts ?? null);
    setOuverte(true);
  }, []);
  const fermerRoue = useCallback(() => setOuverte(false), []);

  const value = useMemo(() => ({ ouverte, options, ouvrirRoue, fermerRoue }), [ouverte, options, ouvrirRoue, fermerRoue]);

  return <RoueContext.Provider value={value}>{children}</RoueContext.Provider>;
}

export function useRoue(): RoueContextValue {
  const ctx = useContext(RoueContext);
  if (!ctx) throw new Error("useRoue doit être utilisé dans RoueProvider");
  return ctx;
}
