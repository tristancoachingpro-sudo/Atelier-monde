import { autocompletion, type CompletionContext, type CompletionResult } from "@codemirror/autocomplete";
import { db } from "@/db/db";

export interface LiensRef {
  onLienChoisi: (nom: string, entiteId: string | null) => void;
}

/** Extension CodeMirror : `[[` déclenche l'autocomplete (noms + alias), avec option de création. */
export function creerExtensionLiens(ref: LiensRef) {
  return autocompletion({
    override: [
      async (context: CompletionContext): Promise<CompletionResult | null> => {
        const match = context.matchBefore(/\[\[([^[\]]*)$/);
        if (!match) return null;
        const saisie = match.text.replace(/^\[\[/, "");
        const q = saisie.trim().toLowerCase();

        const toutes = await db.entites.filter((e) => !e.archive).toArray();
        const correspondances = q
          ? toutes.filter(
              (e) => e.nom.toLowerCase().includes(q) || e.alias.some((a) => a.toLowerCase().includes(q)),
            )
          : toutes.slice(0, 8);

        const options: { label: string; detail: string; apply: (view: import("@codemirror/view").EditorView, c: unknown, from: number, to: number) => void }[] = correspondances.slice(0, 8).map((e) => ({
          label: e.nom,
          detail: e.type as string,
          apply: (view: import("@codemirror/view").EditorView, _c: unknown, from: number, to: number) => {
            const texte = `${e.nom}]]`;
            view.dispatch({
              changes: { from, to, insert: texte },
              selection: { anchor: from + texte.length },
            });
            ref.onLienChoisi(e.nom, e.id);
          },
        }));

        if (saisie.trim().length > 0) {
          options.push({
            label: `+ Créer « ${saisie.trim()} »`,
            detail: "nouvelle entité",
            apply: (view: import("@codemirror/view").EditorView, _c: unknown, from: number, to: number) => {
              const texte = `${saisie.trim()}]]`;
              view.dispatch({
                changes: { from, to, insert: texte },
                selection: { anchor: from + texte.length },
              });
              ref.onLienChoisi(saisie.trim(), null);
            },
          });
        }

        return {
          from: match.from + 2,
          options,
          validFor: /^[^[\]]*$/,
        };
      },
    ],
  });
}
