import { db } from "@/db/db";
import type { Entite, TypeEntite } from "@/types/entites";
import { creerEntite } from "@/lib/entites";

/** Recherche par nom exact ou alias, insensible à la casse. */
export async function trouverEntiteParNom(nom: string): Promise<Entite | undefined> {
  const cible = nom.trim().toLowerCase();
  const toutes = await db.entites.filter((e) => !e.archive).toArray();
  return toutes.find(
    (e) => e.nom.toLowerCase() === cible || e.alias.some((a) => a.toLowerCase() === cible),
  );
}

export async function suggestionsAutocomplete(saisie: string, limite = 8): Promise<Entite[]> {
  const q = saisie.trim().toLowerCase();
  if (!q) return [];
  const toutes = await db.entites.filter((e) => !e.archive).toArray();
  return toutes
    .filter((e) => e.nom.toLowerCase().includes(q) || e.alias.some((a) => a.toLowerCase().includes(q)))
    .sort((a, b) => a.nom.localeCompare(b.nom))
    .slice(0, limite);
}

/** Création en ligne depuis l'éditeur (§10.2) : nom + type, sans quitter le texte. */
export async function creerEntiteEnLigne(nom: string, type: TypeEntite): Promise<Entite> {
  return creerEntite({ type, nom });
}
