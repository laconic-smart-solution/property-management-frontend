/** Dispatched on `window` after the Lily organization cookie is updated (admin-host). */
export const ADMIN_ORGANIZATION_SELECTION_CHANGED =
  "laconic:admin-organization-selection-changed";

export function dispatchAdminOrganizationSelectionChanged(): void {
  window.dispatchEvent(new CustomEvent(ADMIN_ORGANIZATION_SELECTION_CHANGED));
}
