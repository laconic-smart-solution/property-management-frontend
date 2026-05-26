/**
 * A mention variable advertised in the @-menu of a {@link RichTextEditor}.
 *
 * The `id` is the durable token saved to the HTML (`data-mention-id="..."`); the
 * backend resolves the token to a real value at PDF time. `label` is the
 * human-friendly chip text shown in the editor and the menu.
 */
export type MentionVariable = {
  id: string;
  label: string;
  /** Optional short example used as muted secondary text in the menu (e.g. live value). */
  preview?: string;
  /** Optional category grouping (e.g. "Customer", "Service"). Items in the same category render together. */
  category?: string;
};

export type MentionSuggestionItem = MentionVariable;
