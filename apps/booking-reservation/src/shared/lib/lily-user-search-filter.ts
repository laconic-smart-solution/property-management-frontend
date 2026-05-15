/** Combobox search → Lily `POST /users/pageable` filter. */
export function lilyUserSearchFilter(search: string): {
  email?: string;
  username?: string;
} {
  const q = search.trim();
  if (!q) return {};
  if (q.includes("@")) {
    return { email: q };
  }
  return { username: q };
}
