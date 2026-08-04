/** Poids stocké en décimal exact : entier de milliardièmes de %, jamais en flottant binaire. */
export interface PartRoue {
  id: string;
  libelle: string;
  /** poids en micro-pourcents entiers : 100_000_000 = 100 %. Permet 8 décimales de %. */
  poidsMicro: bigint;
  entiteId?: string; // mode comparaison
}

export interface ModeleRoue {
  id: string;
  nom: string;
  statIds: string[];
  creeLe: string;
}

export interface RoueNommee {
  id: string;
  nom: string;
  parts: { libelle: string; poidsMicro: string }[]; // bigint sérialisé en string
  creeLe: string;
}

export const ECHELLE_MICRO = 100_000_000n; // représente 100.000000 %

export function pourcentVersMicro(pct: number): bigint {
  // pct peut avoir jusqu'à 6 décimales ; on convertit via string pour éviter le binaire flottant.
  const [entier, decimales = ""] = pct.toString().split(".");
  const dec6 = (decimales + "000000").slice(0, 6);
  const signe = entier.startsWith("-") ? -1n : 1n;
  const entierAbs = BigInt(entier.replace("-", "") || "0");
  return signe * (entierAbs * 1_000_000n + BigInt(dec6 || "0"));
}

export function microVersPourcent(micro: bigint): number {
  return Number(micro) / 1_000_000;
}

export function sommeMicro(parts: PartRoue[]): bigint {
  return parts.reduce((acc, p) => acc + p.poidsMicro, 0n);
}

/** Tire une part au hasard, pondérée par poidsMicro, sur la somme entière des poids (pas de Math.random() flottant comparé à des %). */
export function tirer(parts: PartRoue[]): PartRoue {
  const total = sommeMicro(parts);
  if (total <= 0n) throw new Error("Somme des poids nulle");
  // tirage entier uniforme sur [0, total)
  const rand = tirageEntierUniforme(total);
  let cumul = 0n;
  for (const p of parts) {
    cumul += p.poidsMicro;
    if (rand < cumul) return p;
  }
  return parts[parts.length - 1];
}

function tirageEntierUniforme(exclusiveMax: bigint): bigint {
  // Génère un entier aléatoire uniforme dans [0, exclusiveMax) via crypto, par rejet.
  const bits = exclusiveMax.toString(2).length;
  const bytes = Math.ceil(bits / 8);
  const maxValForBytes = 1n << BigInt(bytes * 8);
  const limit = maxValForBytes - (maxValForBytes % exclusiveMax);
  const buf = new Uint8Array(bytes);
  let val: bigint;
  do {
    crypto.getRandomValues(buf);
    val = 0n;
    for (const b of buf) val = (val << 8n) | BigInt(b);
  } while (val >= limit);
  return val % exclusiveMax;
}
