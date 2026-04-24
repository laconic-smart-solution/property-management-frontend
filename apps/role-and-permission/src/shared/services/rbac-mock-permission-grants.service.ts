const grantsByKey = new Map<string, Set<number>>();

function cacheKey(roleId: string, domainId: string) {
  return `${roleId}::${domainId}`;
}

function getSet(roleId: string, domainId: string): Set<number> {
  const k = cacheKey(roleId, domainId);
  if (!grantsByKey.has(k)) {
    grantsByKey.set(k, new Set());
  }
  return grantsByKey.get(k)!;
}

/** Checkbox / API state uses numeric `code` from `PermissionDefinition`. */
export function isMockPermissionGranted(
  roleId: string,
  domainId: string,
  code: number,
): boolean {
  return getSet(roleId, domainId).has(code);
}

export function setMockPermissionGranted(
  roleId: string,
  domainId: string,
  code: number,
  granted: boolean,
) {
  const s = getSet(roleId, domainId);
  if (granted) {
    s.add(code);
  } else {
    s.delete(code);
  }
}

export function getMockGrantedCountForModule(
  roleId: string,
  domainId: string,
): number {
  return getSet(roleId, domainId).size;
}
