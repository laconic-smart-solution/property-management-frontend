import type { Editor } from "@tiptap/react";
import { useEffect } from "react";
import {
  findImageResizeNodePos,
  setImagePositionAtPos,
} from "./contract-image-dom";
import {
  getImageEditorOffset,
  isFloatingLayout,
  parseLayoutMode,
  pointerToEditorPosition,
} from "./contract-image-layout";

/** Pixels of movement before we treat the gesture as a drag (not a click). */
const DRAG_THRESHOLD_PX = 3;

/**
 * Drag the selected image anywhere in the editor. Resolves the image from the DOM
 * (selection is often not NodeSelection on mousedown). Non-floating layouts switch to
 * "In front of text" when dragging starts.
 *
 * Pointer capture is taken on the image's NodeView wrapper as soon as the gesture starts,
 * so subsequent moves keep flowing to our handlers even when the cursor leaves the
 * editor area (scroll container clipping, dialog overlays, etc.).
 *
 * Uses a movement threshold so a plain click still reaches the image NodeView — required for
 * the vendored resize-image NodeView, which only adds resize handles after `click` on the container.
 */
export function useContractImageFreeDrag(editor: Editor | null) {
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    let dragging = false;
    let imagePos: number | null = null;
    let captureElement: HTMLElement | null = null;
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    let startClientX = 0;
    let startClientY = 0;
    let activePointerId: number | null = null;

    const editorDomRoot = editor.view.dom;

    const releaseCapture = () => {
      if (activePointerId != null && captureElement) {
        try {
          captureElement.releasePointerCapture(activePointerId);
        } catch {
          /* ignore */
        }
      }
      activePointerId = null;
      captureElement = null;
    };

    const endGesture = () => {
      releaseCapture();
      dragging = false;
      imagePos = null;
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointercancel", onPointerUp);
    };

    const onPointerUp = () => {
      endGesture();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (imagePos == null) return;
      const editorDom = editor.view.dom;

      if (!dragging) {
        if (
          Math.abs(e.clientX - startClientX) < DRAG_THRESHOLD_PX &&
          Math.abs(e.clientY - startClientY) < DRAG_THRESHOLD_PX
        ) {
          return;
        }
        dragging = true;
        const node = editor.state.doc.nodeAt(imagePos);
        if (!node || node.type.name !== "imageResize") {
          endGesture();
          return;
        }
        const mode = parseLayoutMode(node.attrs.layoutMode);
        const nodeDom = editor.view.nodeDOM(imagePos);
        if (!(nodeDom instanceof HTMLElement)) {
          endGesture();
          return;
        }
        if (!isFloatingLayout(mode)) {
          const { posX, posY } = getImageEditorOffset(editorDom, nodeDom);
          editor
            .chain()
            .focus(undefined, { scrollIntoView: false })
            .setNodeSelection(imagePos)
            .setImageLayout("front")
            .setImagePosition(posX, posY)
            .run();
        } else {
          editor
            .chain()
            .focus(undefined, { scrollIntoView: false })
            .setNodeSelection(imagePos)
            .run();
        }
        try {
          nodeDom.setPointerCapture(e.pointerId);
          captureElement = nodeDom;
          activePointerId = e.pointerId;
        } catch {
          /* ignore — capture is best-effort */
        }
      }

      e.preventDefault();

      const { posX, posY } = pointerToEditorPosition(
        editorDom,
        e.clientX,
        e.clientY,
        grabOffsetX,
        grabOffsetY,
      );
      setImagePositionAtPos(editor, imagePos, posX, posY);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-resize-image-ui]")) return;

      const pos = findImageResizeNodePos(editor, target);
      if (pos == null) return;

      const node = editor.state.doc.nodeAt(pos);
      if (!node || node.type.name !== "imageResize") return;

      const nodeDom = editor.view.nodeDOM(pos);
      if (!(nodeDom instanceof HTMLElement)) return;
      if (!nodeDom.contains(target)) return;

      const nodeRect = nodeDom.getBoundingClientRect();
      grabOffsetX = e.clientX - nodeRect.left;
      grabOffsetY = e.clientY - nodeRect.top;
      startClientX = e.clientX;
      startClientY = e.clientY;
      imagePos = pos;
      dragging = false;

      document.addEventListener("pointermove", onPointerMove);
      document.addEventListener("pointerup", onPointerUp);
      document.addEventListener("pointercancel", onPointerUp);
    };

    editorDomRoot.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      editorDomRoot.removeEventListener("pointerdown", onPointerDown, true);
      endGesture();
    };
  }, [editor]);
}
