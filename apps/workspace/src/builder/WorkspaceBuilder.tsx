import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { ConfirmAlertModal, showToast } from "@repo/ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import WidgetPalette from "./canvas/WidgetPalette";
import WorkspaceCanvas from "./canvas/WorkspaceCanvas";
import { useWorkspaceLayout } from "./state/useWorkspaceLayout";
import { useWorkspaceRoles } from "@workspace/shared/queries/use-workspace-roles";

export default function WorkspaceBuilder() {
  const { roles, isLoading: isRolesLoading } = useWorkspaceRoles();

  const user = useAuthStore((s) => s.user);
  const session = readSessionFromCookies();
  const effectiveUser = user ?? session?.user;
  const canEditLayout =
    effectiveUser?.role === "admin" ||
    effectiveUser?.email?.toLowerCase().includes("admin") ||
    effectiveUser?.name?.toLowerCase().includes("admin");

  const myAccountLabel = effectiveUser?.email
    ? `My Account (${effectiveUser.email})`
    : effectiveUser?.name
      ? `My Account (${effectiveUser.name})`
      : "My Account (Admin)";

  // The user's role ID (defaults to 2 for admin / manager account)
  const defaultAdminRoleId = useMemo(() => {
    if (effectiveUser?.roleId) return effectiveUser.roleId;
    const matchRole = roles.find(
      (r) =>
        (effectiveUser?.roleName && r.name.toLowerCase() === effectiveUser.roleName.toLowerCase()) ||
        r.name.toLowerCase() === "admin" ||
        r.name.toLowerCase() === "manager" ||
        r.id === 2,
    );
    return matchRole?.id ?? 2;
  }, [effectiveUser, roles]);

  const [selectedRoleKey, setSelectedRoleKey] = useState<string>("my-account");

  const activeRoleId = useMemo(() => {
    if (selectedRoleKey === "my-account") {
      return defaultAdminRoleId;
    }
    const parsed = Number(selectedRoleKey);
    return !Number.isNaN(parsed) && parsed > 0 ? parsed : defaultAdminRoleId;
  }, [selectedRoleKey, defaultAdminRoleId]);

  const activeRole = useMemo(() => {
    if (selectedRoleKey === "my-account") {
      return myAccountLabel;
    }
    const found = roles.find((r) => String(r.id) === selectedRoleKey);
    return found?.name ?? `Role ${selectedRoleKey}`;
  }, [selectedRoleKey, myAccountLabel, roles]);

  const [editMode, setEditMode] = useState(true);
  const [draggingItemType, setDraggingItemType] = useState<string | null>(null);
  const [removeAllOpen, setRemoveAllOpen] = useState(false);

  const {
    widgets,
    layout,
    addWidget,
    removeWidget,
    removeAll,
    updateLayout,
    setVariant,
    save,
    isDirty,
  } = useWorkspaceLayout(activeRole, activeRoleId);

  if (!canEditLayout) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-12 text-center shadow-xs">
        <ShieldAlert className="size-10 text-amber-500" />
        <h2 className="mt-3 text-sm font-semibold text-foreground">
          View Only Workspace
        </h2>
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
          Your account has view access only. You need an administrator account
          to customize and save workspace layouts.
        </p>
        <Link
          to="/workspace"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Workspace</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-4 text-foreground">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/workspace"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          <span>Overview</span>
        </Link>

        <select
          value={selectedRoleKey}
          onChange={(e) => setSelectedRoleKey(e.target.value)}
          className="h-9 cursor-pointer rounded-lg border border-border bg-card px-3 text-[13px] text-foreground"
        >
          <optgroup label="Personal Account">
            <option value="my-account">{myAccountLabel}</option>
          </optgroup>
          {roles.length > 0 && (
            <optgroup label="Organization Roles">
              {roles.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <button
          type="button"
          onClick={() => setEditMode((m) => !m)}
          disabled={!activeRole}
          className="h-9 cursor-pointer rounded-lg border border-primary bg-primary px-3 text-[13px] text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {editMode ? "Preview as user" : "Back to editing"}
        </button>
        {editMode ? (
          <>
            <div className="ml-auto flex items-center gap-2">
              {isDirty ? (
                <span className="text-[11px] text-muted-foreground">
                  Unsaved changes
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => setRemoveAllOpen(true)}
                disabled={widgets.length === 0 || !activeRole}
                className="h-9 cursor-pointer rounded-lg border border-border bg-card px-3 text-[13px] text-foreground hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:bg-card disabled:hover:text-foreground"
              >
                Remove all
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!activeRole) return;
                  try {
                    await save();
                    showToast.success({
                      title: "Layout saved",
                      description: `Saved layout for ${activeRole} (Role ID: ${activeRoleId}).`,
                    });
                  } catch (err) {
                    showToast.error({
                      title: "Failed to save layout",
                      description: "Could not persist layout to database. Please check your network or try again.",
                    });
                  }
                }}
                disabled={!isDirty || !activeRole}
                className="h-9 cursor-pointer rounded-lg border border-border bg-foreground px-3 text-[13px] text-background hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Save layout
              </button>
            </div>
            <ConfirmAlertModal
              open={removeAllOpen}
              onOpenChange={setRemoveAllOpen}
              title="Remove all widgets?"
              description={`This clears every widget from the ${activeRole} layout. It isn't saved until you click Save layout.`}
              confirmLabel="Remove all"
              destructive
              onConfirm={() => {
                removeAll();
                showToast.success({
                  title: "All widgets removed",
                  description: "Click Save layout to keep this.",
                });
              }}
            />
          </>
        ) : null}
      </div>
      {/* Preview mode drops the palette entirely rather than reserving its
          space — the canvas is capped to a comfortable fixed width and
          centered in the freed-up room, like a real end-user dashboard,
          instead of stretching wall-to-wall or sitting flush left. */}
      <div
        className={`flex min-h-0 flex-1 gap-4 ${editMode ? "" : "justify-center"}`}
      >
        {editMode && <WidgetPalette onItemDragStart={setDraggingItemType} />}
        <div className={editMode ? "contents" : "w-full max-w-[1100px]"}>
          <WorkspaceCanvas
            widgets={widgets}
            layout={layout}
            editMode={editMode}
            draggingItemType={draggingItemType}
            onDropNewItem={(itemType, pos) => addWidget(itemType, pos)}
            onRemoveWidget={removeWidget}
            onSetVariant={setVariant}
            onLayoutChange={updateLayout}
          />
        </div>
      </div>
    </div>
  );
}
