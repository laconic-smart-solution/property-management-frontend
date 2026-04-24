const BASE = "/users";

export const rbacPath = {
  roleList: () => `${BASE}/roles`,
  roleDetail: (roleId: string) => `${BASE}/roles/${encodeURIComponent(roleId)}`,
} as const;
