import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  createMockRole,
  getMockRoleById,
  listMockRoles,
} from "@role-and-permission/shared/services/rbac-mock-roles.service";
import {
  isMockPermissionGranted,
  setMockPermissionGranted,
} from "@role-and-permission/shared/services/rbac-mock-permission-grants.service";
import type { RbacRole } from "@role-and-permission/shared/types/rp-api.types";

type Ctx = {
  roles: RbacRole[];
  permissionEpoch: number;
  refresh: () => void;
  addRole: (input: { name: string; description: string }) => RbacRole;
  getRole: (id: string) => RbacRole | undefined;
  isPermissionGranted: (
    roleId: string,
    domainId: string,
    code: number,
  ) => boolean;
  setPermissionGranted: (
    roleId: string,
    domainId: string,
    code: number,
    granted: boolean,
  ) => void;
};

const MockRolesContext = createContext<Ctx | null>(null);

export function MockRolesProvider({ children }: { children: React.ReactNode }) {
  const [tick, setTick] = useState(0);
  const [permEpoch, setPermEpoch] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);
  const bumpPermissions = useCallback(() => setPermEpoch((n) => n + 1), []);
  const roles = useMemo(() => {
    void tick;
    return listMockRoles();
  }, [tick]);

  const addRole = useCallback(
    (input: { name: string; description: string }) => {
      const r = createMockRole(input);
      refresh();
      return r;
    },
    [refresh],
  );

  const getRole = useCallback(
    (id: string) => {
      void tick;
      return getMockRoleById(id);
    },
    [tick],
  );

  const isPermissionGranted = useCallback(
    (roleId: string, domainId: string, code: number) => {
      void permEpoch;
      return isMockPermissionGranted(roleId, domainId, code);
    },
    [permEpoch],
  );

  const setPermissionGranted = useCallback(
    (roleId: string, domainId: string, code: number, granted: boolean) => {
      setMockPermissionGranted(roleId, domainId, code, granted);
      bumpPermissions();
    },
    [bumpPermissions],
  );

  const value = useMemo(
    () => ({
      roles,
      permissionEpoch: permEpoch,
      refresh,
      addRole,
      getRole,
      isPermissionGranted,
      setPermissionGranted,
    }),
    [
      roles,
      permEpoch,
      refresh,
      addRole,
      getRole,
      isPermissionGranted,
      setPermissionGranted,
    ],
  );

  return (
    <MockRolesContext.Provider value={value}>
      {children}
    </MockRolesContext.Provider>
  );
}

export function useMockRoles() {
  const c = useContext(MockRolesContext);
  if (!c) {
    throw new Error("useMockRoles must be used under MockRolesProvider");
  }
  return c;
}
