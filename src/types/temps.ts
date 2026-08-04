/** Date dans l'horloge d'une planète. Granularité jusqu'à l'heure (§7.2). */
export interface DateJeu {
  an: number;
  jour: number;
  heure?: number;
}

/** <0 si a avant b, 0 si égales, >0 si a après b. */
export function comparerDates(a: DateJeu, b: DateJeu): number {
  if (a.an !== b.an) return a.an - b.an;
  if (a.jour !== b.jour) return a.jour - b.jour;
  return (a.heure ?? 0) - (b.heure ?? 0);
}

export function datesEgales(a: DateJeu, b: DateJeu): boolean {
  return comparerDates(a, b) === 0;
}

export function dateMin(a: DateJeu, b: DateJeu): DateJeu {
  return comparerDates(a, b) <= 0 ? a : b;
}

export function dateMax(a: DateJeu, b: DateJeu): DateJeu {
  return comparerDates(a, b) >= 0 ? a : b;
}
