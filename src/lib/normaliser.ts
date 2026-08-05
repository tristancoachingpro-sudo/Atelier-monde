/** Normalise une chaîne pour comparaison : insensible aux accents et à la casse.
 * « Eirvál » et « eirval » doivent se retrouver mutuellement dans toute recherche de l'app. */
export function normaliser(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}
