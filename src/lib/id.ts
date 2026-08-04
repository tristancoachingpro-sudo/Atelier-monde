export function genId(): string {
  return crypto.randomUUID();
}

export function maintenant(): string {
  return new Date().toISOString();
}
