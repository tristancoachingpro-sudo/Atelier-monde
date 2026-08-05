import { autocompletion, type CompletionContext, type CompletionResult } from "@codemirror/autocomplete";
import { db } from "@/db/db";
import { estBrouillon } from "@/types/scenes";
import { normaliser } from "@/lib/normaliser";

export type CibleLien = "entite" | "scene" | "texte" | "creation";

export interface LiensRef {
  /** id vaut null pour une création à faire ; cible dit ce qui a été choisi */
  onLienChoisi: (nom: string, id: string | null, cible: CibleLien) => void;
  /** id du texte courant, pour ne pas se proposer soi-même */
  texteCourantId?: string;
  /** id de la scène courante, pour ne pas se proposer soi-même */
  sceneCouranteId?: string;
}

interface OptionLien {
  label: string;
  detail: string;
  boost?: number;
  apply: (view: import("@codemirror/view").EditorView, c: unknown, from: number, to: number) => void;
}

/**
 * Extension CodeMirror : `[[` propose les entités, les scènes et les textes.
 * Un écrit n'est pas un module à part : on peut renvoyer à n'importe quoi depuis n'importe où.
 */
export function creerExtensionLiens(ref: LiensRef) {
  return autocompletion({
    override: [
      async (context: CompletionContext): Promise<CompletionResult | null> => {
        const match = context.matchBefore(/\[\[([^[\]]*)$/);
        if (!match) return null;
        const saisie = match.text.replace(/^\[\[/, "");
        const q = normaliser(saisie);

        const appliquer =
          (nom: string, id: string | null, cible: CibleLien) =>
          (view: import("@codemirror/view").EditorView, _c: unknown, from: number, to: number) => {
            const texte = `${nom}]]`;
            view.dispatch({
              changes: { from, to, insert: texte },
              selection: { anchor: from + texte.length },
            });
            ref.onLienChoisi(nom, id, cible);
          };

        const options: OptionLien[] = [];

        const entites = await db.entites.filter((e) => !e.archive).toArray();
        for (const e of entites) {
          if (q && !normaliser(e.nom).includes(q) && !e.alias.some((a) => normaliser(a).includes(q))) continue;
          options.push({
            label: e.nom,
            detail: e.type,
            boost: 2,
            apply: appliquer(e.nom, e.id, "entite"),
          });
        }

        const scenes = await db.scenes.filter((s) => !s.archive).toArray();
        for (const s of scenes) {
          if (s.id === ref.sceneCouranteId) continue;
          if (q && !normaliser(s.titre).includes(q)) continue;
          options.push({
            label: s.titre || "Scène sans titre",
            detail: estBrouillon(s) ? "scène · brouillon" : "scène",
            boost: 1,
            apply: appliquer(s.titre || "Scène sans titre", s.id, "scene"),
          });
        }

        const textes = await db.textes.filter((t) => !t.archive).toArray();
        for (const t of textes) {
          if (t.id === ref.texteCourantId) continue;
          if (q && !normaliser(t.titre).includes(q)) continue;
          options.push({
            label: t.titre,
            detail: t.categorie.toLowerCase(),
            boost: 1,
            apply: appliquer(t.titre, t.id, "texte"),
          });
        }

        const limitees = options.slice(0, 12);

        if (saisie.trim().length > 0) {
          limitees.push({
            label: `+ Créer « ${saisie.trim()} »`,
            detail: "nouvelle entité",
            apply: appliquer(saisie.trim(), null, "creation"),
          });
        }

        return {
          from: match.from + 2,
          options: limitees,
          validFor: /^[^[\]]*$/,
        };
      },
    ],
  });
}
