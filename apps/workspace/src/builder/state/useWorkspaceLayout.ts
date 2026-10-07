import { useCallback, useEffect, useMemo, useState } from "react";
import type { Layout } from "react-grid-layout";
import {
  CARD_VARIANTS,
  variantsForWidget,
  type CardVariantKey,
} from "../catalog/card-variants";
import { ITEM_BY_TYPE } from "../catalog/itemCatalog";
import {
  fetchRoleWorkspaceLayout,
  saveRoleWorkspaceLayout,
  type SaveWorkspaceLayoutItemInput,
} from "@workspace/shared/services/workspace-layout.service";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";

export type PlacedWidget = {
  id: string;
  itemType: string;
  variant: CardVariantKey;
};

export type SavedWorkspaceState = {
  widgets: PlacedWidget[];
  layout: Layout[];
};

const EMPTY_STATE: SavedWorkspaceState = { widgets: [], layout: [] };

const storageKey = (role: string) => `workspace-layout:${role}`;

function loadSavedState(role: string): SavedWorkspaceState {
  const saved = localStorage.getItem(storageKey(role));
  if (!saved) return EMPTY_STATE;
  try {
    const parsed = JSON.parse(saved) as Partial<SavedWorkspaceState>;
    return { widgets: parsed.widgets ?? [], layout: parsed.layout ?? [] };
  } catch {
    return EMPTY_STATE;
  }
}

/** Read-only access to a role's saved builder layout */
export function loadSavedWorkspaceLayout(role: string): SavedWorkspaceState {
  return loadSavedState(role);
}

export function useWorkspaceLayout(role: string, roleId?: number | null) {
  const [widgets, setWidgets] = useState<PlacedWidget[]>([]);
  const [layout, setLayout] = useState<Layout[]>([]);
  const [savedSnapshot, setSavedSnapshot] =
    useState<SavedWorkspaceState>(EMPTY_STATE);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      const localState = loadSavedState(role);

      if (roleId) {
        try {
          const orgRaw = readOrganizationIdFromCookie();
          const orgId = orgRaw && !Number.isNaN(Number(orgRaw)) ? Number(orgRaw) : null;
          const backendItems = await fetchRoleWorkspaceLayout(roleId, orgId);

          if (!cancelled) {
            if (backendItems.length > 0) {
              const apiWidgets: PlacedWidget[] = backendItems.map((item) => {
                const uniqueId = item.id ? `${item.widgetKey}-${item.id}` : item.widgetKey;
                return {
                  id: uniqueId,
                  itemType: item.widgetKey,
                  variant: (item.variant as CardVariantKey) || "medium",
                };
              });

              const apiLayout: Layout[] = backendItems.map((item) => {
                const uniqueId = item.id ? `${item.widgetKey}-${item.id}` : item.widgetKey;
                return {
                  i: uniqueId,
                  x: item.xAxis,
                  y: item.yAxis,
                  w: item.width,
                  h: item.height,
                };
              });

              const state: SavedWorkspaceState = {
                widgets: apiWidgets,
                layout: apiLayout,
              };
              setWidgets(apiWidgets);
              setLayout(apiLayout);
              setSavedSnapshot(state);
              localStorage.setItem(storageKey(role), JSON.stringify(state));
              setIsLoading(false);
              return;
            } else {
              // Backend returned 0 saved items for this role
              setWidgets([]);
              setLayout([]);
              setSavedSnapshot(EMPTY_STATE);
              localStorage.removeItem(storageKey(role));
              setIsLoading(false);
              return;
            }
          }
        } catch (err) {
          console.warn("Failed to load layout from backend, using local state", err);
        }
      }

      if (!cancelled) {
        setWidgets(localState.widgets);
        setLayout(localState.layout);
        setSavedSnapshot(localState);
        setIsLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [role, roleId]);

  const addWidget = (itemType: string, position: Layout) => {
    const id = crypto.randomUUID();
    const catalogItem = ITEM_BY_TYPE[itemType];
    const { defaultVariant } = variantsForWidget(catalogItem?.widget);
    setWidgets((prev) => [...prev, { id, itemType, variant: defaultVariant }]);
    setLayout((prev) => [
      ...prev,
      { i: id, x: position.x, y: position.y, w: position.w, h: position.h },
    ]);
  };

  const removeWidget = (id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id));
    setLayout((prev) => prev.filter((l) => l.i !== id));
  };

  const removeAll = () => {
    setWidgets([]);
    setLayout([]);
  };

  const updateLayout = (nextLayout: Layout[]) => {
    setLayout(nextLayout);
  };

  const setVariant = (id: string, variant: CardVariantKey, cols: number) => {
    const size = CARD_VARIANTS[variant];
    if (!size) return;
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, variant } : w)),
    );
    setLayout((prev) =>
      prev.map((l) => {
        if (l.i !== id) return l;
        const maxX = Math.max(0, cols - size.w);
        return { ...l, w: size.w, h: size.h, x: Math.min(l.x, maxX) };
      }),
    );
  };

  const save = useCallback(async () => {
    const next: SavedWorkspaceState = { widgets, layout };
    localStorage.setItem(storageKey(role), JSON.stringify(next));
    setSavedSnapshot(next);

    if (roleId) {
      try {
        const orgRaw = readOrganizationIdFromCookie();
        const orgId = orgRaw && !Number.isNaN(Number(orgRaw)) ? Number(orgRaw) : null;

        const itemsToSave: SaveWorkspaceLayoutItemInput[] = widgets.map((w) => {
          const l = layout.find((item) => item.i === w.id);
          return {
            widgetKey: w.itemType,
            xAxis: l?.x ?? 0,
            yAxis: l?.y ?? 0,
            width: l?.w,
            height: l?.h,
            variant: w.variant,
          };
        });

        const savedItems = await saveRoleWorkspaceLayout(roleId, itemsToSave, orgId);
        return savedItems;
      } catch (err) {
        console.error("Failed to save layout to backend database:", err);
        throw err;
      }
    }
  }, [role, roleId, widgets, layout]);

  const isDirty = useMemo(
    () =>
      JSON.stringify({ widgets, layout }) !== JSON.stringify(savedSnapshot),
    [widgets, layout, savedSnapshot],
  );

  return {
    widgets,
    layout,
    addWidget,
    removeWidget,
    removeAll,
    updateLayout,
    setVariant,
    save,
    isDirty,
    isLoading,
  };
}
