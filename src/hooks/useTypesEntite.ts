import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { labelTypeParDefaut, type TypeEntite } from "@/types/entites";
import type { TypeDefinition } from "@/types/typesEntite";

export interface TypesEntite {
  types: TypeDefinition[];
  /** ids seuls, pratique pour les sélecteurs */
  ids: TypeEntite[];
  labelDe: (id: TypeEntite) => string;
  symboleDe: (id: TypeEntite) => string;
  estSysteme: (id: TypeEntite) => boolean;
}

export function useTypesEntite(): TypesEntite {
  const types =
    useLiveQuery(() => db.typeDefinitions.filter((t) => !t.archive).toArray(), []) ?? [];

  const tries = [...types].sort((a, b) => a.ordre - b.ordre);
  const parId = new Map(tries.map((t) => [t.id, t]));

  return {
    types: tries,
    ids: tries.map((t) => t.id),
    labelDe: (id) => parId.get(id)?.nom ?? labelTypeParDefaut(id),
    symboleDe: (id) => parId.get(id)?.symbole ?? "",
    estSysteme: (id) => parId.get(id)?.systeme ?? false,
  };
}
