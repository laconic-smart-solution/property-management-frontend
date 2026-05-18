import "@tiptap/extension-image";

import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import ImageResize from "../../vendor/tiptap-extension-resize-image/index.js";
import { setImagePositionAtPos, syncAllContractImageDomLayouts } from "./contract-image-dom";
import {
  computeImageLayoutStyles,
  getImageEditorOffset,
  isFloatingLayout,
  parseLayoutMode,
  type ContractImageLayoutAttrs,
  type ContractImageLayoutMode,
} from "./contract-image-layout";

function getSelectedImageResizeNode(editor: Editor) {
  const { selection } = editor.state;
  if (!(selection instanceof NodeSelection)) {
    return null;
  }
  const node = selection.node;
  if (node.type.name !== "imageResize") {
    return null;
  }
  return { node, pos: selection.from };
}

function collectImageZIndexes(editor: Editor): number[] {
  const zs: number[] = [];
  editor.state.doc.descendants((n) => {
    if (n.type.name === "imageResize") {
      const z = n.attrs.zIndex;
      if (typeof z === "number" && !Number.isNaN(z)) {
        zs.push(z);
      }
    }
  });
  return zs;
}

export const ContractImageResize = ImageResize.extend({
  /**
   * ProseMirror/TipTap default `draggable: true` starts native node drag on the image.
   * That consumes the gesture so our free-position pointer drag never runs.
   */
  draggable: false,
  addAttributes() {
    const parent = this.parent?.() ?? {};
    return {
      ...parent,
      layoutMode: {
        default: "block",
        parseHTML: (element) =>
          element.getAttribute("data-layout-mode") ??
          element.closest("[data-layout-mode]")?.getAttribute("data-layout-mode") ??
          "block",
        renderHTML: (attributes) => {
          const mode = parseLayoutMode(attributes.layoutMode);
          return mode === "block" ? {} : { "data-layout-mode": mode };
        },
      },
      posX: {
        default: 24,
        parseHTML: (element) => {
          const raw =
            element.getAttribute("data-pos-x") ??
            element.closest("[data-pos-x]")?.getAttribute("data-pos-x");
          const n = raw ? Number(raw) : 24;
          return Number.isNaN(n) ? 24 : n;
        },
        renderHTML: (attributes) => {
          if (!isFloatingLayout(parseLayoutMode(attributes.layoutMode))) return {};
          return { "data-pos-x": String(attributes.posX ?? 24) };
        },
      },
      posY: {
        default: 24,
        parseHTML: (element) => {
          const raw =
            element.getAttribute("data-pos-y") ??
            element.closest("[data-pos-y]")?.getAttribute("data-pos-y");
          const n = raw ? Number(raw) : 24;
          return Number.isNaN(n) ? 24 : n;
        },
        renderHTML: (attributes) => {
          if (!isFloatingLayout(parseLayoutMode(attributes.layoutMode))) return {};
          return { "data-pos-y": String(attributes.posY ?? 24) };
        },
      },
      zIndex: {
        default: 1,
        parseHTML: (element) => {
          const raw =
            element.getAttribute("data-z-index") ??
            element.closest("[data-z-index]")?.getAttribute("data-z-index");
          const n = raw ? Number(raw) : 1;
          return Number.isNaN(n) ? 1 : n;
        },
        renderHTML: (attributes) => ({
          "data-z-index": String(attributes.zIndex ?? 1),
        }),
      },
    };
  },

  addCommands() {
    const parent = this.parent?.() ?? {};
    return {
      ...parent,
      setImageLayout:
        (layoutMode: ContractImageLayoutMode) =>
        ({ chain, editor }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const nextAttrs: ContractImageLayoutAttrs & Record<string, unknown> = {
            ...hit.node.attrs,
            layoutMode,
          };
          const wasFloating = isFloatingLayout(parseLayoutMode(hit.node.attrs.layoutMode));
          if ((layoutMode === "front" || layoutMode === "behind") && !wasFloating) {
            const nodeDom = editor.view.nodeDOM(hit.pos);
            if (nodeDom instanceof HTMLElement) {
              const offset = getImageEditorOffset(editor.view.dom, nodeDom);
              nextAttrs.posX = offset.posX;
              nextAttrs.posY = offset.posY;
            } else {
              nextAttrs.posX = 24;
              nextAttrs.posY = 24;
            }
          }
          if (layoutMode === "front") {
            nextAttrs.zIndex = Math.max(2, ...collectImageZIndexes(editor), 1);
          }
          if (layoutMode === "behind") {
            nextAttrs.zIndex = 0;
            nextAttrs.posX = nextAttrs.posX ?? hit.node.attrs.posX ?? 24;
            nextAttrs.posY = nextAttrs.posY ?? hit.node.attrs.posY ?? 24;
          }
          const styles = computeImageLayoutStyles(nextAttrs);
          const ok = chain()
            .updateAttributes("imageResize", {
              layoutMode,
              posX: nextAttrs.posX,
              posY: nextAttrs.posY,
              zIndex: nextAttrs.zIndex,
              containerStyle: styles.containerStyle,
              wrapperStyle: styles.wrapperStyle,
            })
            .run();
          if (ok) {
            syncAllContractImageDomLayouts(editor);
          }
          return ok;
        },
      setImagePosition:
        (posX: number, posY: number) =>
        ({ editor }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          return setImagePositionAtPos(editor, hit.pos, posX, posY);
        },
      setImageZIndex:
        (zIndex: number) =>
        ({ chain, editor }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const mode = parseLayoutMode(hit.node.attrs.layoutMode);
          const styles = computeImageLayoutStyles({
            ...hit.node.attrs,
            zIndex,
            layoutMode: mode,
          });
          return chain()
            .updateAttributes("imageResize", {
              zIndex,
              containerStyle: styles.containerStyle,
              wrapperStyle: styles.wrapperStyle,
            })
            .run();
        },
      bringImageForward:
        () =>
        ({ editor, chain }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const cur = typeof hit.node.attrs.zIndex === "number" ? hit.node.attrs.zIndex : 1;
          return chain().setImageZIndex(cur + 1).run();
        },
      sendImageBackward:
        () =>
        ({ editor, chain }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const cur = typeof hit.node.attrs.zIndex === "number" ? hit.node.attrs.zIndex : 1;
          const mode = parseLayoutMode(hit.node.attrs.layoutMode);
          const min = mode === "behind" ? 0 : 1;
          return chain().setImageZIndex(Math.max(min, cur - 1)).run();
        },
      bringImageToFront:
        () =>
        ({ editor, chain }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const max = Math.max(1, ...collectImageZIndexes(editor));
          return chain().setImageZIndex(max + 1).run();
        },
      sendImageToBack:
        () =>
        ({ editor, chain }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const mode = parseLayoutMode(hit.node.attrs.layoutMode);
          return chain().setImageZIndex(mode === "behind" ? 0 : 1).run();
        },
    };
  },
});

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    contractImage: {
      setImageLayout: (layoutMode: ContractImageLayoutMode) => ReturnType;
      setImagePosition: (posX: number, posY: number) => ReturnType;
      setImageZIndex: (zIndex: number) => ReturnType;
      bringImageForward: () => ReturnType;
      sendImageBackward: () => ReturnType;
      bringImageToFront: () => ReturnType;
      sendImageToBack: () => ReturnType;
    };
  }
}
