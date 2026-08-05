import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, placeholder as placeholderExt } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { creerExtensionLiens, type CibleLien } from "@/editor/liensExtension";

export interface EditeurTexteHandle {
  /** insère du texte à la position du curseur, comme le ferait une frappe clavier */
  inserer: (texte: string) => void;
}

interface Props {
  valeur: string;
  onChange: (texte: string) => void;
  onLienChoisi: (nom: string, id: string | null, cible: CibleLien) => void;
  placeholder?: string;
  autoFocus?: boolean;
  texteCourantId?: string;
  sceneCouranteId?: string;
}

const themeEditeur = EditorView.theme({
  "&": { fontSize: "1rem", backgroundColor: "transparent" },
  ".cm-content": { fontFamily: "var(--police-corps)", padding: "4px 0", lineHeight: "1.6" },
  ".cm-scroller": { overflow: "visible" },
  "&.cm-focused": { outline: "none" },
  ".cm-tooltip-autocomplete": {
    background: "var(--fond-eleve)",
    border: "1px solid var(--bordure)",
    borderRadius: "var(--rayon-petit)",
  },
  ".cm-tooltip-autocomplete ul li[aria-selected]": {
    background: "var(--accent)",
    color: "#14140f",
  },
});

const EditeurTexte = forwardRef<EditeurTexteHandle, Props>(function EditeurTexte(
  { valeur, onChange, onLienChoisi, placeholder, autoFocus, texteCourantId, sceneCouranteId },
  ref,
) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onLienRef = useRef(onLienChoisi);
  onChangeRef.current = onChange;
  onLienRef.current = onLienChoisi;

  useEffect(() => {
    if (!hostRef.current) return;

    const state = EditorState.create({
      doc: valeur,
      extensions: [
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        markdown(),
        creerExtensionLiens({
          onLienChoisi: (nom, id, cible) => onLienRef.current(nom, id, cible),
          texteCourantId,
          sceneCouranteId,
        }),
        placeholderExt(placeholder ?? "Écris…"),
        themeEditeur,
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
        }),
      ],
    });

    const view = new EditorView({ state, parent: hostRef.current });
    viewRef.current = view;
    if (autoFocus) view.focus();

    return () => view.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== valeur) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: valeur } });
    }
  }, [valeur]);

  useImperativeHandle(
    ref,
    () => ({
      inserer(texte: string) {
        const view = viewRef.current;
        if (!view) return;
        const { from, to } = view.state.selection.main;
        view.dispatch({ changes: { from, to, insert: texte }, selection: { anchor: from + texte.length } });
        view.focus();
      },
    }),
    [],
  );

  return <div ref={hostRef} className="editeur-texte" />;
});

export default EditeurTexte;
