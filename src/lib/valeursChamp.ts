import type { TypeChamp, SectionDefinition } from "@/types/sections";
import type { DateJeu } from "@/types/temps";
import { formaterDate } from "@/lib/calendrier";

/** Sous-ensemble de SectionDefinition suffisant pour formater/lire une valeur : les appelants
 * n'ont pas toujours une définition complète sous la main (ex : sections personnalisées). */
type DefChamp = Pick<SectionDefinition, "typeChamp" | "unite">;

/** La valeur d'un champ reste stockée en chaîne dans Revision.texte (le mécanisme de révisions
 * datées ne change pas) : ces fonctions sérialisent/interprètent cette chaîne selon le typeChamp. */
export function serialiser(type: TypeChamp, valeur: unknown): string {
  switch (type) {
    case "date":
      return valeur ? JSON.stringify(valeur) : "";
    case "nombre":
      return valeur === undefined || valeur === null || valeur === "" ? "" : String(valeur);
    case "booleen":
      return valeur ? "true" : "false";
    case "choix":
    case "liste":
      return JSON.stringify(valeur ?? []);
    case "couleur":
      return typeof valeur === "string" ? valeur : "";
    case "texte":
    default:
      return typeof valeur === "string" ? valeur : String(valeur ?? "");
  }
}

/** Tolérant à la lecture : renvoie undefined si illisible plutôt que de planter (un champ
 * repassé de "nombre" à "texte" ou inversement ne doit jamais faire crasher la fiche). */
export function deserialiser(type: TypeChamp, brut: string): unknown {
  if (!brut) return type === "choix" || type === "liste" ? [] : undefined;
  try {
    switch (type) {
      case "date": {
        const v = JSON.parse(brut);
        if (v && typeof v.an === "number" && typeof v.jour === "number") return v as DateJeu;
        return undefined;
      }
      case "nombre": {
        const n = Number(brut);
        return Number.isFinite(n) ? n : undefined;
      }
      case "booleen":
        return brut === "true";
      case "choix":
      case "liste": {
        const v = JSON.parse(brut);
        return Array.isArray(v) ? (v as string[]) : undefined;
      }
      case "couleur":
        return brut;
      case "texte":
      default:
        return brut;
    }
  } catch {
    return undefined;
  }
}

export function formaterPourAffichage(def: DefChamp, brut: string): string {
  const type = def.typeChamp ?? "texte";
  if (!brut) return "";
  const valeur = deserialiser(type, brut);

  switch (type) {
    case "date":
      return valeur ? formaterDate(undefined, valeur as DateJeu) : `${brut} · date non valide`;
    case "nombre":
      if (valeur === undefined) return `${brut} · valeur non numérique`;
      return def.unite ? `${valeur} ${def.unite}` : `${valeur}`;
    case "booleen":
      return valeur ? "Oui" : "Non";
    case "choix":
    case "liste":
      return Array.isArray(valeur) && valeur.length > 0 ? valeur.join(" · ") : "";
    case "couleur":
      return brut;
    case "texte":
    default:
      return brut;
  }
}

/** Valeur numérique exploitable pour la vue tableau (tri, somme, moyenne) : undefined pour tout
 * ce qui n'est pas un champ "nombre" lisible. */
export function valeurNumerique(def: DefChamp, brut: string): number | undefined {
  if ((def.typeChamp ?? "texte") !== "nombre" || !brut) return undefined;
  const v = deserialiser("nombre", brut);
  return typeof v === "number" ? v : undefined;
}
