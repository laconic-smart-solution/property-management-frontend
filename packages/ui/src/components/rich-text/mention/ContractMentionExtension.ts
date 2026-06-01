import Mention, { type MentionNodeAttrs } from "@tiptap/extension-mention";

/**
 * TipTap mention node tuned for contract templates: emits durable
 * `data-mention-id` + `data-mention-label` so the backend PDF exporter can
 * resolve tokens to live contract values without depending on the chip text.
 */
export const ContractMention = Mention.extend({
  name: "contractMention",
  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (el) =>
          (el as HTMLElement).getAttribute("data-mention-id") ??
          (el as HTMLElement).getAttribute("data-id"),
        renderHTML: (attrs) =>
          attrs.id ? { "data-mention-id": String(attrs.id) } : {},
      },
      label: {
        default: null,
        parseHTML: (el) =>
          (el as HTMLElement).getAttribute("data-mention-label") ??
          (el as HTMLElement).getAttribute("data-label"),
        renderHTML: (attrs) =>
          attrs.label ? { "data-mention-label": String(attrs.label) } : {},
      },
    };
  },
}).configure({
  HTMLAttributes: {
    class: "mention-chip",
    "data-type": "mention",
  },
  deleteTriggerWithBackspace: true,
  renderText: ({ node }) => {
    const attrs = node.attrs as MentionNodeAttrs;
    return `@${attrs.label ?? attrs.id ?? ""}`;
  },
  renderHTML: ({ node, options }) => {
    const attrs = node.attrs as MentionNodeAttrs;
    const labelText = attrs.label ?? attrs.id ?? "";
    return [
      "span",
      {
        ...options.HTMLAttributes,
        "data-mention-id": attrs.id ?? "",
        "data-mention-label": labelText,
      },
      `@${labelText}`,
    ];
  },
});
