const COTE_MAX = 1200;
const QUALITE_JPEG = 0.8;

/** Redimensionne une image avant stockage (1200 px sur le plus grand côté, JPEG qualité 0,8) :
 * sans ça, quelques photos suffisent à saturer IndexedDB. */
export async function redimensionnerImage(fichier: File): Promise<string> {
  const dataUrlBrut = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(fichier);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image illisible"));
    img.src = dataUrlBrut;
  });

  const ratio = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
  const largeur = Math.max(1, Math.round(image.width * ratio));
  const hauteur = Math.max(1, Math.round(image.height * ratio));

  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrlBrut;
  ctx.drawImage(image, 0, 0, largeur, hauteur);
  return canvas.toDataURL("image/jpeg", QUALITE_JPEG);
}
