import { db } from "@/db/db";
import { genId, maintenant } from "@/lib/id";

export async function ajouterEvenementJournal(date: string, titre: string, texte: string): Promise<void> {
  await db.journalMonde.add({
    id: genId(),
    date: date.trim(),
    titre: titre.trim(),
    texte: texte.trim(),
    creeLe: maintenant(),
  });
}
