import { useState, useEffect, useCallback } from "react";
import { CARD_VARIANTS, variantsForWidget } from "../catalog/card-variants";
import { ITEM_BY_TYPE } from "../catalog/itemCatalog";

const storageKey = (role) => `dashboard-layout:${role}`;

export function useDashboardLayout(role) {
  const [widgets, setWidgets] = useState([]); // [{id, itemType, variant}]
  const [layout, setLayout] = useState([]); // react-grid-layout shape

  useEffect(() => {
    const saved = localStorage.getItem(storageKey(role));
    if (saved) {
      const parsed = JSON.parse(saved);
      setWidgets(parsed.widgets ?? []);
      setLayout(parsed.layout ?? []);
    } else {
      setWidgets([]);
      setLayout([]);
    }
  }, [role]);

  const persist = useCallback(
    (nextWidgets, nextLayout) => {
      localStorage.setItem(storageKey(role), JSON.stringify({ widgets: nextWidgets, layout: nextLayout }));
    },
    [role],
  );

  const addWidget = (itemType, position) => {
    const id = crypto.randomUUID();
    const catalogItem = ITEM_BY_TYPE[itemType];
    const { defaultVariant } = variantsForWidget(catalogItem?.widget);
    const nextWidgets = [...widgets, { id, itemType, variant: defaultVariant }];
    const nextLayout = [...layout, { i: id, x: position.x, y: position.y, w: position.w, h: position.h }];
    setWidgets(nextWidgets);
    setLayout(nextLayout);
    persist(nextWidgets, nextLayout);
  };

  const removeWidget = (id) => {
    const nextWidgets = widgets.filter((w) => w.id !== id);
    const nextLayout = layout.filter((l) => l.i !== id);
    setWidgets(nextWidgets);
    setLayout(nextLayout);
    persist(nextWidgets, nextLayout);
  };

  const updateLayout = (nextLayout) => {
    setLayout(nextLayout);
    persist(widgets, nextLayout);
  };

  /**
   * Resize a placed widget to a different variant — both width AND height
   * change together as one fixed shape per variant (see CARD_VARIANTS),
   * keeping it in-bounds horizontally.
   */
  const setVariant = (id, variant, cols) => {
    const size = CARD_VARIANTS[variant];
    if (!size) return;
    const nextWidgets = widgets.map((w) => (w.id === id ? { ...w, variant } : w));
    const nextLayout = layout.map((l) => {
      if (l.i !== id) return l;
      const maxX = Math.max(0, cols - size.w);
      return { ...l, w: size.w, h: size.h, x: Math.min(l.x, maxX) };
    });
    setWidgets(nextWidgets);
    setLayout(nextLayout);
    persist(nextWidgets, nextLayout);
  };

  return { widgets, layout, addWidget, removeWidget, updateLayout, setVariant };
}
