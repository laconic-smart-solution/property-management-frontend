/**
 * Side-effect: loads `@tiptap/extension-image` module augmentation for `@tiptap/core`
 * so `chain().setImage(...)` is typed. The editor uses vendored ImageResize (JS) that
 * depends on this package at runtime, but TS does not pull in its `.d.ts` otherwise.
 */
import "@tiptap/extension-image";
