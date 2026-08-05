import { db } from "@/db/db";
import { normaliser } from "@/lib/normaliser";

export interface LienResolu {
  nom: string;
  cible: "entite" | "scene" | "texte" | "introuvable";
  id?: string;
  detail?: string;
}

/** Extrait tous les [[...]] d'un texte, sans doublon, dans l'ordre d'apparition. */
export function extraireLiens(texte: string): string[] {
  const trouves: string[] = [];
  const re = /\[\[([^[\]]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(texte)) !== null) {
    const nom = m[1].trim();
    if (nom && !trouves.includes(nom)) trouves.push(nom);
  }
  return trouves;
}

/** Résout chaque nom vers une entité, une scène ou un texte. L'entité l'emporte en cas d'homonymie. */
export async function resoudreLiens(noms: string[]): Promise<LienResolu[]> {
  if (noms.length === 0) return [];

  const [entites, scenes, textes] = await Promise.all([
    db.entites.filter((e) => !e.archive).toArray(),
    db.scenes.filter((s) => !s.archive).toArray(),
    db.textes.filter((t) => !t.archive).toArray(),
  ]);

  return noms.map((nom) => {
    const cle = normaliser(nom);

    const entite = entites.find(
      (e) => normaliser(e.nom) === cle || e.alias.some((a) => normaliser(a) === cle),
    );
    if (entite) return { nom, cible: "entite" as const, id: entite.id, detail: entite.type };

    const scene = scenes.find((s) => normaliser(s.titre) === cle);
    if (scene) return { nom, cible: "scene" as const, id: scene.id, detail: "scène" };

    const texte = textes.find((t) => normaliser(t.titre) === cle);
    if (texte) return { nom, cible: "texte" as const, id: texte.id, detail: texte.categorie.toLowerCase() };

    return { nom, cible: "introuvable" as const };
  });
}

export function cheminVers(lien: LienResolu): string | null {
  if (!lien.id) return null;
  if (lien.cible === "entite") return `/fiche/${lien.id}`;
  if (lien.cible === "scene") return `/ecrire/${lien.id}`;
  if (lien.cible === "texte") return `/texte/${lien.id}`;
  return null;
}
