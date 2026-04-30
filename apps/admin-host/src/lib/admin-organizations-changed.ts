export const ADMIN_ORGANIZATIONS_CHANGED = "admin-organizations-changed";

export type AdminOrganizationsChangedDetail = {
  removedId?: number;
};

export function emitOrganizationsDirectoryChanged(
  detail: AdminOrganizationsChangedDetail = {},
): void {
  window.dispatchEvent(
    new CustomEvent(ADMIN_ORGANIZATIONS_CHANGED, { detail }),
  );
}
