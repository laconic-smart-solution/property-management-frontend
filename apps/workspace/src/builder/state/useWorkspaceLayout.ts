import { useCallback, useEffect, useMemo, useState } from "react";
import type { Layout } from "react-grid-layout";
import { CARD_VARIANTS, variantsForWidget, type CardVariantKey } from "../catalog/card-variants";
import { ITEM_BY_TYPE } from "../catalog/itemCatalog";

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
  const parsed = JSON.parse(saved) as Partial<SavedWorkspaceState>;
  return { widgets: parsed.widgets ?? [], layout: parsed.layout ?? [] };
}

/** Read-only access to a role's saved builder layout — used by /dashboard
 * to render what was built, without pulling in the editing API. */
export function loadSavedWorkspaceLayout(role: string): SavedWorkspaceState {
  return loadSavedState(role);
}

// Edits (drag, drop, resize, remove) only touch local state — nothing hits
// localStorage until `save()` is called explicitly, mirroring how this will
// work once a real API backs it (PUT the whole layout on Save, not on every
// drag frame). `isDirty` compares the working state against the last saved
// snapshot so the Save button can reflect whether there's anything to save.
export function useWorkspaceLayout(role: string) {
  const [widgets, setWidgets] = useState<PlacedWidget[]>([]);
  const [layout, setLayout] = useState<Layout[]>([]);
  const [savedSnapshot, setSavedSnapshot] = useState<SavedWorkspaceState>(EMPTY_STATE);

  useEffect(() => {
    const state = loadSavedState(role);
    setWidgets(state.widgets);
    setLayout(state.layout);
    setSavedSnapshot(state);
  }, [role]);

  const addWidget = (itemType: string, position: Layout) => {
    const id = crypto.randomUUID();
    const catalogItem = ITEM_BY_TYPE[itemType];
    const { defaultVariant } = variantsForWidget(catalogItem?.widget);
    setWidgets((prev) => [...prev, { id, itemType, variant: defaultVariant }]);
    setLayout((prev) => [...prev, { i: id, x: position.x, y: position.y, w: position.w, h: position.h }]);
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

  /**
   * Resize a placed widget to a different variant — both width AND height
   * change together as one fixed shape per variant (see CARD_VARIANTS),
   * keeping it in-bounds horizontally.
   */
  const setVariant = (id: string, variant: CardVariantKey, cols: number) => {
    const size = CARD_VARIANTS[variant];
    if (!size) return;
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, variant } : w)));
    setLayout((prev) =>
      prev.map((l) => {
        if (l.i !== id) return l;
        const maxX = Math.max(0, cols - size.w);
        return { ...l, w: size.w, h: size.h, x: Math.min(l.x, maxX) };
      }),
    );
  };

  const save = useCallback(() => {
    const next: SavedWorkspaceState = { widgets, layout };
    localStorage.setItem(storageKey(role), JSON.stringify(next));
    setSavedSnapshot(next);
  }, [role, widgets, layout]);

  const isDirty = useMemo(
    () => JSON.stringify({ widgets, layout }) !== JSON.stringify(savedSnapshot),
    [widgets, layout, savedSnapshot],
  );

  return { widgets, layout, addWidget, removeWidget, removeAll, updateLayout, setVariant, save, isDirty };
}
