import { useCallback, useEffect, useMemo, useState } from "react";
import { AxiosError } from "axios";
import { showToast } from "@repo/ui";
import {
  clearOrganizationIdCookie,
  dispatchAdminOrganizationSelectionChanged,
  readOrganizationIdFromCookie,
  writeOrganizationIdToCookie,
} from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import { organizationService } from "@/shared/services/organization.service";
import type { OrganizationDto } from "@/shared/types/organization.types";
import {
  ADMIN_ORGANIZATIONS_CHANGED,
  type AdminOrganizationsChangedDetail,
} from "@/lib/admin-organizations-changed";
import { markAdminOrgConfirmedForSession } from "@/lib/admin-org-session";
import { getSessionUserNumericId, isSessionAdmin } from "@/shared/auth/session-user-id";
import { useLocation, useNavigate } from "react-router-dom";

const ORG_PAGE_SIZE = 100;

function errMsg(e: unknown): string {
  if (e instanceof AxiosError) {
    return (
      (e.response?.data as { message?: string } | undefined)?.message ||
      e.message
    );
  }
  if (e instanceof Error) return e.message;
  return "Failed to load organizations";
}

export function orgInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${(parts[0]![0] ?? "").toUpperCase()}${(parts[1]![0] ?? "").toUpperCase()}`;
}

export function orgSubtitleLine(o: OrganizationDto): string {
  if (o.code?.trim()) return o.code.trim();
  return "Organization";
}

export function orgDetailLine(o: OrganizationDto): string {
  const sub = o.code?.trim() ? o.code.trim() : "No code set";
  return `${sub} · #${o.id}`;
}

export function useOrganizationSwitcher() {
  const [orgs, setOrgs] = useState<OrganizationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string>(() => {
    return readOrganizationIdFromCookie() ?? "";
  });

  const navigate = useNavigate();
  const location = useLocation();
  const canManageOrganizations = isSessionAdmin();
  const authRevision = useAuthStore(
    (s) => `${s.isAuthenticated}:${s.user?.id ?? ""}:${s.user?.role ?? ""}`,
  );

  const loadOrgs = useCallback(async () => {
    setLoading(true);
    try {
      const admin = isSessionAdmin();
      const userId = getSessionUserNumericId();

      if (!admin) {
        if (userId == null) {
          setOrgs([]);
          return;
        }
      }

      const filter = admin ? undefined : { currentUserId: userId! };

      const collected: OrganizationDto[] = [];
      let pageNumber = 1;
      let totalPages = 1;
      do {
        const { items, meta } = await organizationService.page({
          pageNumber,
          pageSize: ORG_PAGE_SIZE,
          sortBy: "name",
          sortOrder: "ASC",
          filter,
        });
        collected.push(...items);
        totalPages = Math.max(1, meta?.totalPages ?? 1);
        pageNumber += 1;
      } while (pageNumber <= totalPages);
      setOrgs(collected);
    } catch (e: unknown) {
      showToast.error({ title: errMsg(e) });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrgs();
  }, [loadOrgs, authRevision]);

  useEffect(() => {
    const handler = (e: Event) => {
      void loadOrgs();
      const detail = (e as CustomEvent<AdminOrganizationsChangedDetail>).detail;
      const rid = detail?.removedId;
      if (rid != null && String(rid) === selected) {
        setSelected("");
        clearOrganizationIdCookie();
        dispatchAdminOrganizationSelectionChanged();
      }
    };
    window.addEventListener(ADMIN_ORGANIZATIONS_CHANGED, handler);
    return () =>
      window.removeEventListener(ADMIN_ORGANIZATIONS_CHANGED, handler);
  }, [loadOrgs, selected]);

  const selectedIdNum = useMemo(
    () => (selected && /^\d+$/.test(selected) ? Number(selected) : null),
    [selected],
  );
  const selectedOrg = useMemo(
    () =>
      selectedIdNum != null ? orgs.find((o) => o.id === selectedIdNum) : null,
    [orgs, selectedIdNum],
  );

  useEffect(() => {
    if (loading || orgs.length === 0) return;

    const inList =
      selected !== "" && orgs.some((o) => String(o.id) === selected);
    if (inList) return;

    const first = orgs[0];
    if (first == null) return;

    const firstId = String(first.id);
    setSelected(firstId);
    writeOrganizationIdToCookie(firstId);
    markAdminOrgConfirmedForSession(firstId);
    dispatchAdminOrganizationSelectionChanged();
  }, [loading, orgs, selected]);

  const onPick = (id: string) => {
    setSelected(id);
    if (id) {
      writeOrganizationIdToCookie(id);
      markAdminOrgConfirmedForSession(id);
      dispatchAdminOrganizationSelectionChanged();
      const picked = orgs.find((o) => String(o.id) === id);
      if (picked) {
        showToast.success({ title: `Switched to ${picked.name}` });
      }
    }
    navigate("/home");
  };

  const onOpenWorkspaceSelector = () => {
    const current = `${location.pathname}${location.search}`;
    const qs = new URLSearchParams({ switch: "1" });
    if (current && current !== "/select-organization") {
      qs.set("next", current);
    }
    navigate(`/select-organization?${qs.toString()}`);
  };

  const onManage = () => {
    navigate("/organizations");
  };

  return {
    orgs,
    loading,
    selected,
    selectedOrg,
    canManageOrganizations,
    onPick,
    onOpenWorkspaceSelector,
    onManage,
  };
}
