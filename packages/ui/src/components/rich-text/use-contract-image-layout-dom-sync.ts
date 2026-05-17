import type { Editor } from "@tiptap/react";
import { useEffect } from "react";
import { syncAllContractImageDomLayouts } from "./contract-image-dom";

/** Re-apply floating image CSS after the resize extension sanitizes wrapper styles. */
export function useContractImageLayoutDomSync(editor: Editor | null) {
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const sync = () => {
      if (editor.isDestroyed) return;
      syncAllContractImageDomLayouts(editor);
    };

    sync();
    editor.on("transaction", sync);
    editor.on("selectionUpdate", sync);

    return () => {
      editor.off("transaction", sync);
      editor.off("selectionUpdate", sync);
    };
  }, [editor]);
}
