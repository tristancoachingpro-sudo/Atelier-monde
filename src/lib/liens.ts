import { db } from "@/db/db";
import type { Entite, TypeEntite } from "@/types/entites";
import { creerEntite } from "@/lib/entites";
import { normaliser } from "@/lib/normaliser";

/** Recherche par nom exact ou alias, insensible aux accents et à la casse. */
export async function trouverEntiteParNom(nom: string): Promise<Entite | undefined> {
  const cible = normaliser(nom);
  const toutes = await db.entites.filter((e) => !e.archive).toArray();
  return toutes.find(
    (e) => normaliser(e.nom) === cible || e.alias.some((a) => normaliser(a) === cible),
  );
}

export async function suggestionsAutocomplete(saisie: string, limite = 8): Promise<Entite[]> {
  const q = normaliser(saisie);
  if (!q) return [];
  const toutes = await db.entites.filter((e) => !e.archive).toArray();
  return toutes
    .filter((e) => normaliser(e.nom).includes(q) || e.alias.some((a) => normaliser(a).includes(q)))
    .sort((a, b) => a.nom.localeCompare(b.nom))
    .slice(0, limite);
}

/** Création en ligne depuis l'éditeur (§10.2) : nom + type, sans quitter le texte. */
export async function creerEntiteEnLigne(nom: string, type: TypeEntite): Promise<Entite> {
  return creerEntite({ type, nom });
}
