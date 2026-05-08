/** Dispatched on `window` after the Lily organization cookie is updated (admin shell). */
export const ADMIN_ORGANIZATION_SELECTION_CHANGED =
  "laconic:admin-organization-selection-changed";

export function dispatchAdminOrganizationSelectionChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ADMIN_ORGANIZATION_SELECTION_CHANGED));
}
