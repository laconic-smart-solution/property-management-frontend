import type { RbacRole } from "@role-and-permission/shared/types/rp-api.types";

const seed: RbacRole[] = [
  {
    id: "role_org_admin",
    name: "Organization Admin",
    description: "Intended to map to full product access for an organization (mock).",
    createdAt: new Date("2025-10-01T00:00:00.000Z").toISOString(),
  },
  {
    id: "role_property_manager",
    name: "Property Manager",
    description: "Property and unit operations; mock role for field staff.",
    createdAt: new Date("2025-11-12T00:00:00.000Z").toISOString(),
  },
  {
    id: "role_readonly",
    name: "Read only",
    description: "View-only across modules when wired to the API (mock).",
    createdAt: new Date("2026-01-05T00:00:00.000Z").toISOString(),
  },
];

let roles: RbacRole[] = [...seed];

export function listMockRoles(): RbacRole[] {
  return [...roles].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getMockRoleById(id: string): RbacRole | undefined {
  return roles.find((r) => r.id === id);
}

export function createMockRole(input: {
  name: string;
  description: string;
}): RbacRole {
  const id = `role_${Date.now()}`;
  const row: RbacRole = {
    id,
    name: input.name.trim(),
    description: input.description.trim(),
    createdAt: new Date().toISOString(),
  };
  roles = [row, ...roles];
  return row;
}
