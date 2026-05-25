import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import {
  computeImageLayoutStyles,
  isFloatingLayout,
  parseLayoutMode,
  type ContractImageLayoutAttrs,
} from "./contract-image-layout";

/** Find document position of the imageResize node that contains `target`. */
export function findImageResizeNodePos(editor: Editor, target: HTMLElement): number | null {
  const { view } = editor;
  if (!view.dom.contains(target)) return null;

  let found: number | null = null;
  view.state.doc.descendants((node, pos) => {
    if (found != null) return false;
    if (node.type.name !== "imageResize") return true;
    const dom = view.nodeDOM(pos);
    if (dom instanceof HTMLElement && (dom === target || dom.contains(target))) {
      found = pos;
      return false;
    }
    return true;
  });
  return found;
}

/**
 * The resize-image extension sanitizes wrapperStyle and strips `position` / `left` / `top`.
 * Apply floating layout directly on the node-view wrapper so drag and "in front" work.
 */
export function applyFloatingStylesToWrapper(
  wrapper: HTMLElement,
  attrs: ContractImageLayoutAttrs & Record<string, unknown>,
): void {
  const mode = parseLayoutMode(attrs.layoutMode);
  if (!isFloatingLayout(mode)) {
    wrapper.style.removeProperty("position");
    wrapper.style.removeProperty("left");
    wrapper.style.removeProperty("top");
    wrapper.style.removeProperty("z-index");
    delete wrapper.dataset.contractImageFloat;
    return;
  }

  const x = typeof attrs.posX === "number" && !Number.isNaN(attrs.posX) ? attrs.posX : 24;
  const y = typeof attrs.posY === "number" && !Number.isNaN(attrs.posY) ? attrs.posY : 24;
  const z = typeof attrs.zIndex === "number" && !Number.isNaN(attrs.zIndex) ? attrs.zIndex : 1;

  wrapper.style.setProperty("position", "absolute", "important");
  wrapper.style.setProperty("left", `${x}px`, "important");
  wrapper.style.setProperty("top", `${y}px`, "important");
  wrapper.style.setProperty("z-index", String(z), "important");
  wrapper.style.setProperty("margin", "0", "important");
  wrapper.dataset.contractImageFloat = "true";
}

export function syncAllContractImageDomLayouts(editor: Editor): void {
  const { view, state } = editor;
  state.doc.descendants((node, pos) => {
    if (node.type.name !== "imageResize") return;
    const dom = view.nodeDOM(pos);
    if (dom instanceof HTMLElement) {
      applyFloatingStylesToWrapper(dom, node.attrs);
    }
  });
}

export function setImagePositionAtPos(
  editor: Editor,
  imagePos: number,
  posX: number,
  posY: number,
): boolean {
  const node = editor.state.doc.nodeAt(imagePos);
  if (!node || node.type.name !== "imageResize") return false;

  const mode = parseLayoutMode(node.attrs.layoutMode);
  if (!isFloatingLayout(mode)) return false;

  const styles = computeImageLayoutStyles({
    ...node.attrs,
    posX,
    posY,
    layoutMode: mode,
  });

  const tr = editor.state.tr.setNodeMarkup(imagePos, undefined, {
    ...node.attrs,
    posX,
    posY,
    containerStyle: styles.containerStyle,
    wrapperStyle: styles.wrapperStyle,
  });
  tr.setSelection(NodeSelection.create(tr.doc, imagePos));
  editor.view.dispatch(tr);
  syncAllContractImageDomLayouts(editor);
  return true;
}
