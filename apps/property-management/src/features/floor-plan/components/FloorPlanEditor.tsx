import { Button, showToast } from "@repo/ui";
import { createRandomId } from "@repo/utils";
import Konva from "konva";
import { Move, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import {
  Group,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
  Transformer,
} from "react-konva";
import {
  DEFAULT_BLOCK_COLOR,
  PIXELS_PER_METER,
  UNIT_TYPE_COLORS,
} from "../floor-plan.constants";
import type {
  BlockData,
  BlockUnitData,
  EditorTool,
  LayoutJSON,
  UnitPayload,
} from "../floor-plan.types";
import {
  blocksInSameCodeUnit,
  cloneBlocksSnapshot,
  detectPendingCodeMerge,
  parseServerUnitId,
  reconcileCodeUnits,
} from "../floor-plan.code-unit";
import { normalizeEditorBlocks } from "../floor-plan.normalize";
import { FloorPlanSelectedUnitForm } from "./FloorPlanSelectedUnitForm";
import {
  clampBlockToCanvas,
  countOverlaps,
  normalizeRotationDeg,
  SNAP_TO_BLOCK_METERS,
  snapDragDeltaMeters,
  snapMeters,
  validateNoOverlaps,
} from "../floor-plan.utils";
import { FloorPlanStatusBar } from "./editor/FloorPlanStatusBar";
import { FloorPlanToolbar } from "./editor/FloorPlanToolbar";
import { FloorPlanTypeLegend } from "./editor/FloorPlanTypeLegend";

const MIN_BLOCK_M = 1;

/** User zoom multiplier on top of viewport fit scale (wheel + toolbar). */
const MIN_USER_ZOOM = 0.35;
const MAX_USER_ZOOM = 4;
const ZOOM_STEP = 1.12;

function newId(): string {
  return createRandomId();
}

function emptyUnitData(): BlockUnitData {
  return {
    code: "",
    name: "",
    unitTypeId: null,
    capacity: 1,
    price_per_minute: 0,
    minimum_reservation_time_hours: undefined,
    available_from_time: "",
    available_to_time: "",
    bookable: true,
    rentable: false,
    virtual_office: false,
    is_facility: false,
    need_approval: true,
    status: "AVAILABLE",
  };
}

function colorsFromApiColor(hex: string) {
  const h = hex.replace("#", "").trim();
  if (h.length === 6) {
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const bb = parseInt(h.slice(4, 6), 16);
    return {
      fill: `rgba(${r},${g},${bb},0.14)`,
      stroke: `#${h}`,
      text: `rgb(${Math.max(0, Math.floor(r * 0.35))},${Math.max(0, Math.floor(g * 0.35))},${Math.max(0, Math.floor(bb * 0.35))})`,
    };
  }
  return { fill: hex, stroke: hex, text: hex };
}

function colorsForBlock(b: BlockData) {
  const ud = b.unit_data;
  if (ud?.unitTypeColor) return colorsFromApiColor(ud.unitTypeColor);
  const t = ud?.type;
  if (t && UNIT_TYPE_COLORS[t]) return UNIT_TYPE_COLORS[t];
  return DEFAULT_BLOCK_COLOR;
}

function unitDataTypeLabel(ud: BlockUnitData): string {
  if (ud.unitTypeName?.trim()) return ud.unitTypeName;
  const t = ud.type;
  if (t) return t.replaceAll("_", " ");
  return "Unassigned";
}

/** Center of block in meters (rotation pivot). */
function blockCenterM(b: BlockData): { x: number; y: number } {
  return {
    x: b.pos_x + b.width_m / 2,
    y: b.pos_y + b.length_m / 2,
  };
}

export interface FloorPlanEditorProps {
  canvasWidth: number;
  canvasHeight: number;
  initialLayout?: LayoutJSON;
  gridSize?: number;
  /** Persist full floor layout after a successful unit save (e.g. PATCH floor `layout`). */
  onSaveLayout: (layout: LayoutJSON) => void | Promise<void>;
  /** Create unit from canvas; return new server unit id for block linkage. */
  onSaveUnit: (unit: UnitPayload) => void | Promise<{ unitId: number } | void>;
  /** Remove a unit from the server when its last block is deleted from the floor plan. */
  onDeleteUnit?: (unitId: number) => void | Promise<void>;
}

export function FloorPlanEditor({
  canvasWidth,
  canvasHeight,
  initialLayout,
  gridSize = 1,
  onSaveLayout,
  onSaveUnit,
  onDeleteUnit,
}: FloorPlanEditorProps) {
  const stageViewportRef = useRef<HTMLDivElement>(null);
  /** Horizontal ruler strip — scroll synced with {@link stageViewportRef} X. */
  const rulerHScrollRef = useRef<HTMLDivElement>(null);

  const syncHorizontalScrollFromViewport = useCallback((scrollLeft: number) => {
    const r = rulerHScrollRef.current;
    if (r && Math.abs(r.scrollLeft - scrollLeft) > 0.5)
      r.scrollLeft = scrollLeft;
  }, []);

  const syncViewportScrollFromRuler = useCallback((scrollLeft: number) => {
    const v = stageViewportRef.current;
    if (v && Math.abs(v.scrollLeft - scrollLeft) > 0.5)
      v.scrollLeft = scrollLeft;
  }, []);
  /** Shrinks the canvas to fit the viewport (no scroll). */
  const [fitScale, setFitScale] = useState(1);
  const [userZoom, setUserZoom] = useState(1);

  const clampUserZoom = useCallback((z: number) => {
    return Math.min(MAX_USER_ZOOM, Math.max(MIN_USER_ZOOM, z));
  }, []);

  useLayoutEffect(() => {
    const el = stageViewportRef.current;
    if (!el) return;
    const fullW = canvasWidth * PIXELS_PER_METER;
    const fullH = canvasHeight * PIXELS_PER_METER;
    const ro = new ResizeObserver(() => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (cw < 8 || ch < 8) return;
      setFitScale(Math.min(1, cw / fullW, ch / fullH));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [canvasWidth, canvasHeight]);

  const ppm = PIXELS_PER_METER * fitScale * userZoom;
  const stageW = canvasWidth * ppm;
  const stageH = canvasHeight * ppm;

  const [blocks, setBlocks] = useState<BlockData[]>(() => {
    if (initialLayout?.blocks?.length) {
      return reconcileCodeUnits(normalizeEditorBlocks(initialLayout.blocks));
    }
    return [];
  });

  const [tool, setTool] = useState<EditorTool>("select");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snap, setSnap] = useState(true);
  const [cursorM, setCursorM] = useState({ x: 0, y: 0 });
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [drawCurrent, setDrawCurrent] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [overlapFlash, setOverlapFlash] = useState<string | null>(null);
  const [saveLayoutPending, setSaveLayoutPending] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  /** Block ids for the unit being edited — fixed until selection changes or successful save. */
  const [editingGroupBlockIds, setEditingGroupBlockIds] = useState<string[]>([]);
  /** Canvas snapshot when the current block was selected (discard restores this). */
  const [blocksSnapshotBeforeEdit, setBlocksSnapshotBeforeEdit] = useState<
    BlockData[] | null
  >(null);

  const stageRef = useRef<Konva.Stage | null>(null);
  const rectRefs = useRef<Record<string, Konva.Rect | null>>({});
  const groupRefs = useRef<Record<string, Konva.Group | null>>({});
  const dragStartRef = useRef<{
    starts: Record<string, { x: number; y: number }>;
  } | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const rotationSliderPushedRef = useRef(false);
  /** Reads hour-price field draft as price-per-minute when saving unit (before blur). */
  const hourPriceDraftCommitRef = useRef<(() => number) | null>(null);
  const promoHourPriceDraftCommitRef = useRef<(() => number) | null>(null);

  const pastRef = useRef<BlockData[][]>([]);
  const futureRef = useRef<BlockData[][]>([]);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;

  const pushHistory = useCallback(() => {
    pastRef.current.push(blocks.map((b) => ({ ...b })));
    futureRef.current = [];
  }, [blocks]);

  const undo = useCallback(() => {
    const prev = pastRef.current.pop();
    if (!prev) return;
    futureRef.current.push(blocks.map((b) => ({ ...b })));
    setBlocks(prev);
  }, [blocks]);

  const redo = useCallback(() => {
    const next = futureRef.current.pop();
    if (!next) return;
    pastRef.current.push(blocks.map((b) => ({ ...b })));
    setBlocks(next);
  }, [blocks]);

  const selectedBlock = useMemo(
    () => blocks.find((b) => b.block_id === selectedId) ?? null,
    [blocks, selectedId],
  );

  useLayoutEffect(() => {
    if (!selectedId) {
      setEditingGroupBlockIds([]);
      setBlocksSnapshotBeforeEdit(null);
      return;
    }
    const current = blocksRef.current;
    const sel = current.find((b) => b.block_id === selectedId);
    if (!sel) return;
    const group = blocksInSameCodeUnit(sel, current);
    setEditingGroupBlockIds(group.map((b) => b.block_id));
    setBlocksSnapshotBeforeEdit(cloneBlocksSnapshot(current));
  }, [selectedId]);

  const selectedGroupBlocks = useMemo(() => {
    if (!selectedBlock || editingGroupBlockIds.length === 0) return [];
    const idSet = new Set(editingGroupBlockIds);
    return blocks.filter((b) => idSet.has(b.block_id));
  }, [blocks, selectedBlock, editingGroupBlockIds]);

  const lockTypeAndStatus = useMemo(() => {
    if (selectedGroupBlocks.length < 2) return false;
    return selectedGroupBlocks.some(
      (b) => parseServerUnitId(b.unit_id) != null,
    );
  }, [selectedGroupBlocks]);

  const overlapCount = useMemo(() => countOverlaps(blocks), [blocks]);
  const hasOverlaps = overlapCount > 0;

  const savedUnitGroups = useMemo(() => {
    const g = new Set<string>();
    for (const b of blocks) {
      const id = parseServerUnitId(b.unit_id);
      if (id != null) g.add(String(id));
    }
    return g.size;
  }, [blocks]);

  const unsavedBlocks = useMemo(
    () => blocks.filter((b) => !b.unit_id).length,
    [blocks],
  );

  const rotationSliderDeg = useMemo(() => {
    if (!selectedBlock) return 0;
    return Math.round(normalizeRotationDeg(selectedBlock.rotation)) % 360;
  }, [selectedBlock]);

  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;
    if (!selectedId) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }
    const rect = rectRefs.current[selectedId];
    if (rect) {
      tr.nodes([rect]);
      tr.getLayer()?.batchDraw();
    } else {
      tr.nodes([]);
    }
  }, [selectedId, blocks]);

  function metersFromStagePointer(): { x: number; y: number } | null {
    const stage = stageRef.current;
    if (!stage) return null;
    const p = stage.getRelativePointerPosition();
    if (!p) return null;
    let x = p.x / ppm;
    let y = p.y / ppm;
    x = Math.max(0, Math.min(canvasWidth, x));
    y = Math.max(0, Math.min(canvasHeight, y));
    if (snap) {
      x = snapMeters(x, gridSize);
      y = snapMeters(y, gridSize);
    }
    return { x, y };
  }

  function handleStageWheel(e: Konva.KonvaEventObject<WheelEvent>) {
    e.evt.preventDefault();
    const dy = e.evt.deltaY;
    setUserZoom((z) => clampUserZoom(dy > 0 ? z / ZOOM_STEP : z * ZOOM_STEP));
  }

  /** Drag-to-pan state — moves the surrounding viewport's scroll, not the Konva stage. */
  const [isPanning, setIsPanning] = useState(false);
  const panRef = useRef<{
    startClientX: number;
    startClientY: number;
    startScrollLeft: number;
    startScrollTop: number;
    moved: boolean;
    wasModifierGesture: boolean;
  } | null>(null);

  const startPan = useCallback(
    (evt: MouseEvent, wasModifierGesture: boolean) => {
      const viewport = stageViewportRef.current;
      if (!viewport) return;
      panRef.current = {
        startClientX: evt.clientX,
        startClientY: evt.clientY,
        startScrollLeft: viewport.scrollLeft,
        startScrollTop: viewport.scrollTop,
        moved: false,
        wasModifierGesture,
      };
      setIsPanning(true);
    },
    [],
  );

  useEffect(() => {
    if (!isPanning) return;
    const onMove = (e: MouseEvent) => {
      const st = panRef.current;
      const viewport = stageViewportRef.current;
      if (!st || !viewport) return;
      const dx = e.clientX - st.startClientX;
      const dy = e.clientY - st.startClientY;
      if (!st.moved && Math.hypot(dx, dy) > 3) st.moved = true;
      viewport.scrollLeft = st.startScrollLeft - dx;
      viewport.scrollTop = st.startScrollTop - dy;
    };
    const onUp = () => {
      const st = panRef.current;
      panRef.current = null;
      setIsPanning(false);
      // Plain click on empty canvas (no drag) still clears selection — preserves the
      // old single-click behavior for select/move tools.
      if (
        st &&
        !st.moved &&
        !st.wasModifierGesture &&
        (tool === "select" || tool === "move")
      ) {
        setSelectedId(null);
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [isPanning, tool]);

  function handleStageMouseMove() {
    const m = metersFromStagePointer();
    if (m) setCursorM(m);
    if (drawStart && tool === "draw") {
      const cur = metersFromStagePointer();
      if (cur) setDrawCurrent(cur);
    }
  }

  function handleStageMouseDown(e: Konva.KonvaEventObject<MouseEvent>) {
    const stage = e.target.getStage();
    if (!stage) return;
    const isCanvas =
      e.target === stage ||
      (e.target instanceof Konva.Rect && e.target.name() === "floor-bg");

    /**
     * Pan-gesture rules:
     *  - Middle mouse OR Alt/Meta + left mouse → always pan, in any tool.
     *  - Left mouse on empty canvas in select/move tool → pan; plain click without
     *    drag still clears selection (handled in the document mouseup handler).
     *  - Left mouse in draw tool stays "draw" so existing block creation works.
     */
    const isModifierPan =
      e.evt.button === 1 || (e.evt.button === 0 && (e.evt.altKey || e.evt.metaKey));
    const isCanvasPan =
      isCanvas && e.evt.button === 0 && (tool === "select" || tool === "move");
    if (isModifierPan || isCanvasPan) {
      if (tool !== "draw" || isModifierPan) {
        e.evt.preventDefault();
        startPan(e.evt, isModifierPan);
        return;
      }
    }

    if (!isCanvas) return;
    const m = metersFromStagePointer();
    if (!m) return;

    if (tool === "draw") {
      pushHistory();
      setDrawStart({ ...m });
      setDrawCurrent(m);
      return;
    }
    setSelectedId(null);
  }

  function handleStageMouseUp() {
    if (!drawStart || !drawCurrent || tool !== "draw") {
      setDrawStart(null);
      setDrawCurrent(null);
      return;
    }

    let x1 = Math.min(drawStart.x, drawCurrent.x);
    let y1 = Math.min(drawStart.y, drawCurrent.y);
    let x2 = Math.max(drawStart.x, drawCurrent.x);
    let y2 = Math.max(drawStart.y, drawCurrent.y);

    if (snap) {
      x1 = snapMeters(x1, gridSize);
      y1 = snapMeters(y1, gridSize);
      x2 = snapMeters(x2, gridSize);
      y2 = snapMeters(y2, gridSize);
    }

    const width_m = Math.max(MIN_BLOCK_M, x2 - x1);
    const length_m = Math.max(MIN_BLOCK_M, y2 - y1);

    const block_id = newId();
    const group_id = block_id;

    let newBlock: BlockData = {
      block_id,
      unit_id: null,
      pos_x: x1,
      pos_y: y1,
      width_m,
      length_m,
      rotation: 0,
      color: DEFAULT_BLOCK_COLOR.stroke,
      unit_data: null,
      group_id,
      parent_block_id: null,
      attach_edge: null,
      attach_offset: null,
    };

    newBlock = clampBlockToCanvas(newBlock, canvasWidth, canvasHeight);

    if (!validateNoOverlaps(blocks, newBlock)) {
      setOverlapFlash(newBlock.block_id);
      window.setTimeout(() => setOverlapFlash(null), 600);
      showToast.error({
        title: "Overlap",
        description: "Blocks cannot occupy the same space.",
      });
      setDrawStart(null);
      setDrawCurrent(null);
      return;
    }

    setBlocks((prev) => [...prev, newBlock]);
    setSelectedId(block_id);
    setTool("select");
    setDrawStart(null);
    setDrawCurrent(null);
  }

  async function deleteSelected() {
    if (!selectedBlock || deletePending) return;
    const inGroup = blocksInSameCodeUnit(selectedBlock, blocks);
    const primary = [...inGroup].sort((a, b) =>
      a.block_id.localeCompare(b.block_id),
    )[0]!;

    if (inGroup.length > 1) {
      const ok = window.confirm(
        `Remove this block from the unit shape? (${inGroup.length} blocks in group)`,
      );
      if (!ok) return;
    }

    const serverUnitId = parseServerUnitId(primary.unit_id);
    const removingWholeUnit = inGroup.length === 1;
    if (removingWholeUnit && serverUnitId != null && !onDeleteUnit) {
      showToast.error({
        title: "Cannot delete unit",
        description: "Delete unit handler is not configured.",
      });
      return;
    }

    const nextBlocks = blocks.filter((b) => b.block_id !== selectedId);

    let patchPayload: UnitPayload | null = null;
    if (!removingWholeUnit && serverUnitId != null) {
      const remaining = inGroup.filter((b) => b.block_id !== selectedId);
      const prim = remaining[0]!;
      const ud = prim.unit_data ?? emptyUnitData();
      if (!ud.code.trim() || !ud.name.trim()) {
        showToast.error({
          title: "Cannot update unit",
          description:
            "This unit is missing code or name; fix details before removing a block from a multi-block unit.",
        });
        return;
      }
      let total = 0;
      for (const b of remaining) {
        total += b.width_m * b.length_m;
      }
      if (ud.unitTypeId == null || ud.unitTypeId <= 0) {
        showToast.error({
          title: "Unit type required",
          description: "Choose a unit type before changing this unit’s shape.",
        });
        return;
      }
      patchPayload = {
        code: ud.code.trim(),
        name: ud.name.trim(),
        unitTypeId: ud.unitTypeId,
        capacity: ud.capacity,
        total_area_sqm: total,
        price_per_minute: ud.price_per_minute,
        minimum_reservation_time_hours: ud.minimum_reservation_time_hours,
        available_from_time: ud.available_from_time,
        available_to_time: ud.available_to_time,
        bookable: ud.bookable,
        rentable: ud.rentable,
        virtual_office: ud.virtual_office,
        virtual_office_max_slots: ud.virtual_office_max_slots,
        is_facility: ud.is_facility,
        need_approval: ud.need_approval,
        status: ud.status,
        existing_unit_id: serverUnitId,
        blocks: remaining.map((b) => ({
          block_id: b.block_id,
          pos_x: b.pos_x,
          pos_y: b.pos_y,
          width_m: b.width_m,
          length_m: b.length_m,
          rotation: b.rotation,
          parent_block_id: b.parent_block_id,
          attach_edge: b.attach_edge,
          attach_offset: b.attach_offset,
        })),
      };
    }

    pushHistory();

    setDeletePending(true);
    try {
      if (removingWholeUnit) {
        if (serverUnitId != null) {
          await Promise.resolve(onDeleteUnit!(serverUnitId));
        }
      } else if (patchPayload) {
        await Promise.resolve(onSaveUnit(patchPayload));
      }

      setBlocks(nextBlocks);

      try {
        await Promise.resolve(onSaveLayout(buildLayoutJSON(nextBlocks)));
      } catch {
        showToast.error({
          title: "Floor layout not saved",
          description:
            "The unit change was applied, but updating the floor layout failed. Try again.",
        });
      }

      setSelectedId(null);
    } catch {
      /* delete/update mutation surfaces errors */
    } finally {
      setDeletePending(false);
    }
  }

  function duplicateSelected() {
    if (!selectedBlock) return;
    pushHistory();
    const copy: BlockData = {
      ...selectedBlock,
      block_id: newId(),
      unit_id: null,
      pos_x: Math.min(
        canvasWidth - selectedBlock.width_m,
        selectedBlock.pos_x + gridSize,
      ),
      pos_y: selectedBlock.pos_y,
      parent_block_id: null,
      attach_edge: null,
      attach_offset: null,
      group_id: newId(),
    };
    const c2 = clampBlockToCanvas(copy, canvasWidth, canvasHeight);
    if (!validateNoOverlaps(blocks, c2)) {
      showToast.error({ title: "No room to duplicate" });
      return;
    }
    setBlocks((prev) => reconcileCodeUnits([...prev, c2]));
    setSelectedId(c2.block_id);
  }

  function buildLayoutJSON(nextBlocks: BlockData[]): LayoutJSON {
    return {
      canvas: {
        width_m: canvasWidth,
        height_m: canvasHeight,
        grid_size: gridSize,
      },
      blocks: nextBlocks,
    };
  }

  async function handleSaveLayoutOnly() {
    if (hasOverlaps) {
      showToast.error({ title: "Fix overlaps before saving layout" });
      return;
    }
    if (saveLayoutPending) return;
    setSaveLayoutPending(true);
    try {
      await Promise.resolve(onSaveLayout(buildLayoutJSON(blocks)));
    } catch {
      showToast.error({
        title: "Floor layout not saved",
        description: "Could not persist the canvas. Try again.",
      });
    } finally {
      setSaveLayoutPending(false);
    }
  }

  async function handleSaveUnit() {
    if (!selectedBlock || !selectedGroupBlocks.length) return;
    const syncBlocks = reconcileCodeUnits(blocks);
    const sel = syncBlocks.find((b) => b.block_id === selectedId);
    if (!sel) return;

    const codeBlocks = blocksInSameCodeUnit(sel, syncBlocks);
    const primary = [...codeBlocks].sort((a, b) =>
      a.block_id.localeCompare(b.block_id),
    )[0]!;
    const ud = primary.unit_data ?? emptyUnitData();
    if (!ud.code.trim() || !ud.name.trim()) {
      showToast.error({
        title: "Missing fields",
        description: "Code and name are required to save a unit.",
      });
      return;
    }
    if (hasOverlaps) {
      showToast.error({ title: "Fix overlaps before saving units" });
      return;
    }
    if (ud.unitTypeId == null || ud.unitTypeId <= 0) {
      showToast.error({
        title: "Unit type required",
        description: "Select a unit type from the classification list.",
      });
      return;
    }

    const pricePerMinuteCommitted =
      hourPriceDraftCommitRef.current?.() ?? ud.price_per_minute;

    const promoPerMinuteCommitted =
      promoHourPriceDraftCommitRef.current?.() ??
      ud.promo_price_per_minute ??
      0;

    let total = 0;
    for (const b of codeBlocks) {
      total += b.width_m * b.length_m;
    }

    const serverIds = [
      ...new Set(
        codeBlocks
          .map((b) => parseServerUnitId(b.unit_id))
          .filter((x): x is number => x != null),
      ),
    ];
    const canonicalId =
      serverIds.length > 0 ? Math.min(...serverIds) : undefined;
    const idsToDelete =
      canonicalId != null ? serverIds.filter((id) => id !== canonicalId) : [];

    if (idsToDelete.length > 0 && !onDeleteUnit) {
      showToast.error({
        title: "Cannot merge units",
        description: "Delete-unit handler is not configured.",
      });
      return;
    }

    try {
      for (const id of idsToDelete) {
        await Promise.resolve(onDeleteUnit!(id));
      }
    } catch {
      return;
    }

    const payload: UnitPayload = {
      code: ud.code.trim(),
      name: ud.name.trim(),
      unitTypeId: ud.unitTypeId,
      capacity: ud.capacity,
      total_area_sqm: total,
      price_per_minute: pricePerMinuteCommitted,
      promo_price_per_minute: promoPerMinuteCommitted,
      minimum_reservation_time_hours: ud.minimum_reservation_time_hours,
      available_from_time: ud.available_from_time,
      available_to_time: ud.available_to_time,
      bookable: ud.bookable,
      rentable: ud.rentable,
      virtual_office: ud.virtual_office,
      virtual_office_max_slots: ud.virtual_office_max_slots,
      price_per_month: ud.price_per_month,
      price_per_year: ud.price_per_year,
      deposit_price_per_day: ud.deposit_price_per_day,
      is_facility: ud.is_facility,
      need_approval: ud.need_approval,
      status: ud.status,
      existing_unit_id: canonicalId,
      blocks: codeBlocks.map((b) => ({
        block_id: b.block_id,
        pos_x: b.pos_x,
        pos_y: b.pos_y,
        width_m: b.width_m,
        length_m: b.length_m,
        rotation: b.rotation,
        parent_block_id: b.parent_block_id,
        attach_edge: b.attach_edge,
        attach_offset: b.attach_offset,
      })),
    };

    let nextBlocks: BlockData[];
    try {
      const result = await Promise.resolve(onSaveUnit(payload));
      const uid =
        result && typeof result === "object" && "unitId" in result
          ? String(result.unitId)
          : canonicalId != null
            ? String(canonicalId)
            : `local-${newId()}`;
      const mergedUd = {
        ...(primary.unit_data ?? ud),
        price_per_minute: pricePerMinuteCommitted,
        promo_price_per_minute: promoPerMinuteCommitted,
      };
      nextBlocks = reconcileCodeUnits(
        syncBlocks.map((b) => {
          if (!codeBlocks.some((g) => g.block_id === b.block_id)) return b;
          return {
            ...b,
            unit_id: uid,
            unit_data: { ...mergedUd },
          };
        }),
      );
    } catch {
      return;
    }

    try {
      await Promise.resolve(onSaveLayout(buildLayoutJSON(nextBlocks)));
    } catch {
      showToast.error({
        title: "Floor layout not saved",
        description:
          "The unit was saved, but updating the floor layout failed. Try saving the unit again.",
      });
    }

    setBlocks(nextBlocks);
    const selAfter = nextBlocks.find((b) => b.block_id === selectedId);
    if (selAfter) {
      const group = blocksInSameCodeUnit(selAfter, nextBlocks);
      setEditingGroupBlockIds(group.map((b) => b.block_id));
      setBlocksSnapshotBeforeEdit(cloneBlocksSnapshot(nextBlocks));
    }
  }

  function updateGroupUnitData(patch: Partial<BlockUnitData>) {
    if (!selectedBlock || editingGroupBlockIds.length === 0) return;
    const idSet = new Set(editingGroupBlockIds);
    setBlocks((prev) =>
      prev.map((b) => {
        if (!idSet.has(b.block_id)) return b;
        const base = b.unit_data ?? emptyUnitData();
        return { ...b, unit_data: { ...base, ...patch } };
      }),
    );
  }

  function discardUnitEdits() {
    if (!blocksSnapshotBeforeEdit) return;
    pushHistory();
    const restored = blocksSnapshotBeforeEdit;
    setBlocks(restored);
    const sel = restored.find((b) => b.block_id === selectedId);
    if (sel) {
      const group = blocksInSameCodeUnit(sel, restored);
      setEditingGroupBlockIds(group.map((b) => b.block_id));
    }
  }

  function applyGroupRotation(deg: number) {
    if (!selectedBlock || editingGroupBlockIds.length === 0) return;
    const next = normalizeRotationDeg(deg);
    const idSet = new Set(editingGroupBlockIds);
    setBlocks((prev) =>
      prev.map((b) =>
        idSet.has(b.block_id) ? { ...b, rotation: next } : b,
      ),
    );
  }

  function cycleRotation() {
    if (!selectedBlock) return;
    pushHistory();
    applyGroupRotation(selectedBlock.rotation + 5);
  }

  const undoRef = useRef(undo);
  const redoRef = useRef(redo);
  const handleSaveUnitRef = useRef(handleSaveUnit);
  const deleteSelectedRef = useRef(deleteSelected);
  const duplicateSelectedRef = useRef(duplicateSelected);
  const cycleRotationRef = useRef(cycleRotation);
  undoRef.current = undo;
  redoRef.current = redo;
  handleSaveUnitRef.current = handleSaveUnit;
  deleteSelectedRef.current = deleteSelected;
  duplicateSelectedRef.current = duplicateSelected;
  cycleRotationRef.current = cycleRotation;

  //temporary remove keyboard shortcuts
  // useEffect(() => {
  //   const onKey = (e: KeyboardEvent) => {
  //     const meta = e.ctrlKey || e.metaKey;
  //     if (meta && e.key === "z" && !e.shiftKey) {
  //       e.preventDefault();
  //       undoRef.current();
  //       return;
  //     }
  //     if (meta && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
  //       e.preventDefault();
  //       redoRef.current();
  //       return;
  //     }
  //     if (meta && e.key === "s") {
  //       e.preventDefault();
  //       void handleSaveUnitRef.current();
  //       return;
  //     }
  //     if (e.key === "v" || e.key === "V") setTool("select");
  //     if (e.key === "m" || e.key === "M") setTool("move");
  //     if (e.key === "r" || e.key === "R") setTool("draw");
  //     if (e.key === "g" || e.key === "G") setSnap((s) => !s);
  //     if (e.key === "o" || e.key === "O") cycleRotationRef.current();
  //     if (e.key === "Escape") {
  //       setSelectedId(null);
  //       setDrawStart(null);
  //       setDrawCurrent(null);
  //     }
  //     if (e.key === "Delete") {
  //       if (selectedIdRef.current) deleteSelectedRef.current();
  //     }
  //     if (meta && e.key === "d" && selectedIdRef.current) {
  //       e.preventDefault();
  //       duplicateSelectedRef.current();
  //     }
  //   };
  //   window.addEventListener("keydown", onKey);
  //   return () => window.removeEventListener("keydown", onKey);
  // }, []);

  const previewRect = useMemo(() => {
    if (!drawStart || !drawCurrent) return null;
    const x1 = Math.min(drawStart.x, drawCurrent.x);
    const y1 = Math.min(drawStart.y, drawCurrent.y);
    const x2 = Math.max(drawStart.x, drawCurrent.x);
    const y2 = Math.max(drawStart.y, drawCurrent.y);
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }, [drawStart, drawCurrent]);

  const gridLines = useMemo(() => {
    const lines: ReactElement[] = [];
    const boldEvery = 5;
    for (let m = 0; m <= canvasWidth; m += gridSize) {
      const x = m * ppm;
      const bold = m % (gridSize * boldEvery) === 0;
      lines.push(
        <Line
          key={`v-${m}`}
          points={[x, 0, x, stageH]}
          stroke={bold ? "rgba(68,64,60,0.42)" : "rgba(120,113,108,0.28)"}
          strokeWidth={bold ? 1.35 : 0.85}
          listening={false}
        />,
      );
    }
    for (let m = 0; m <= canvasHeight; m += gridSize) {
      const y = m * ppm;
      const bold = m % (gridSize * boldEvery) === 0;
      lines.push(
        <Line
          key={`h-${m}`}
          points={[0, y, stageW, y]}
          stroke={bold ? "rgba(68,64,60,0.42)" : "rgba(120,113,108,0.28)"}
          strokeWidth={bold ? 1.35 : 0.85}
          listening={false}
        />,
      );
    }
    return lines;
  }, [canvasWidth, canvasHeight, gridSize, ppm, stageH, stageW]);

  const cellPx = gridSize * ppm;

  const ud =
    selectedGroupBlocks.find((b) => b.unit_data)?.unit_data ??
    selectedGroupBlocks[0]?.unit_data ??
    null;
  const form = ud ?? emptyUnitData();

  const pendingCodeMerge = useMemo(
    () => detectPendingCodeMerge(blocks, editingGroupBlockIds, form.code),
    [blocks, editingGroupBlockIds, form.code],
  );

  return (
    <div className="flex flex-col gap-2">
      <FloorPlanToolbar
        tool={tool}
        onToolChange={setTool}
        selectedBlock={selectedBlock}
        snap={snap}
        onSnapChange={setSnap}
        cursorM={cursorM}
        rotationSliderDeg={rotationSliderDeg}
        onRotationSliderPointerDown={() => {
          if (selectedBlock && !rotationSliderPushedRef.current) {
            pushHistory();
            rotationSliderPushedRef.current = true;
          }
        }}
        onRotationSliderPointerUp={() => {
          rotationSliderPushedRef.current = false;
        }}
        onRotationSliderPointerLeave={(e) => {
          if (e.buttons === 0) rotationSliderPushedRef.current = false;
        }}
        onRotationChange={applyGroupRotation}
        onDuplicate={() => duplicateSelected()}
        zoomPercent={Math.round(userZoom * 100)}
        onZoomIn={() => setUserZoom((z) => clampUserZoom(z * ZOOM_STEP))}
        onZoomOut={() => setUserZoom((z) => clampUserZoom(z / ZOOM_STEP))}
        onZoomReset={() => setUserZoom(1)}
      />
      {/* 
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={hasOverlaps || saveLayoutPending}
          onClick={() => void handleSaveLayoutOnly()}
        >
          {saveLayoutPending ? "Saving…" : "Save layout"}
        </Button>
      </div> */}

      <FloorPlanTypeLegend blocks={blocks} />

      <div className="flex h-[min(70vh,720px)] min-h-[280px] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white lg:flex-row lg:overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <div
              ref={rulerHScrollRef}
              className="ml-7 shrink-0 overflow-x-auto overflow-y-hidden border-b border-stone-200 bg-stone-50 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              onScroll={(e) =>
                syncViewportScrollFromRuler(e.currentTarget.scrollLeft)
              }
            >
              <div
                className="flex h-5"
                style={{ width: stageW, minWidth: stageW }}
              >
                {Array.from(
                  { length: Math.ceil(canvasWidth / gridSize) + 1 },
                  (_, i) => {
                    const m = i * gridSize;
                    if (m > canvasWidth) return null;
                    const isBold = i % 5 === 0;
                    return (
                      <div
                        key={m}
                        className="relative shrink-0"
                        style={{ width: cellPx }}
                      >
                        {isBold && (
                          <span className="absolute left-0 top-0.5 -translate-x-1/2 text-[9px] text-stone-400">
                            {m}
                          </span>
                        )}
                        <div
                          className="absolute bottom-0 left-0 bg-stone-300"
                          style={{
                            width: 0.5,
                            height: isBold ? 8 : 4,
                          }}
                        />
                      </div>
                    );
                  },
                )}
              </div>
            </div>

            <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
              {/* Pan/zoom hint badge — overlays the canvas, doesn't reserve layout space. */}
              <div className="pointer-events-none absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-stone-500 shadow-sm backdrop-blur">
                <Move className="size-3" aria-hidden /> Drag to pan · Scroll to zoom
              </div>
              <div className="flex w-7 shrink-0 flex-col self-stretch overflow-hidden border-r border-stone-200 bg-stone-50">
                {Array.from(
                  { length: Math.ceil(canvasHeight / gridSize) + 1 },
                  (_, i) => {
                    const m = i * gridSize;
                    if (m > canvasHeight) return null;
                    const isBold = i % 5 === 0;
                    return (
                      <div
                        key={m}
                        className="relative shrink-0"
                        style={{ height: cellPx }}
                      >
                        {isBold && (
                          <span className="absolute right-1 top-0 -translate-y-1/2 text-[9px] text-stone-400">
                            {m}
                          </span>
                        )}
                        <div
                          className="absolute right-0 top-0 bg-stone-300"
                          style={{
                            height: 0.5,
                            width: isBold ? 8 : 4,
                          }}
                        />
                      </div>
                    );
                  },
                )}
              </div>

              <div
                ref={stageViewportRef}
                className={`relative min-h-0 min-w-0 flex-1 overflow-auto ${
                  isPanning
                    ? "cursor-grabbing"
                    : tool === "select" || tool === "move"
                      ? "cursor-grab"
                      : ""
                }`}
                onScroll={(e) =>
                  syncHorizontalScrollFromViewport(e.currentTarget.scrollLeft)
                }
              >
                <Stage
                  width={stageW}
                  height={stageH}
                  ref={stageRef}
                  onMouseMove={handleStageMouseMove}
                  onMouseUp={handleStageMouseUp}
                  onWheel={handleStageWheel}
                  className="bg-[#e8e7e4]"
                >
                  <Layer>
                    <Rect
                      name="floor-bg"
                      width={stageW}
                      height={stageH}
                      fill="#ebeae6"
                      onMouseDown={handleStageMouseDown}
                    />
                    {gridLines}
                    {previewRect && previewRect.w > 0 && previewRect.h > 0 ? (
                      <>
                        <Rect
                          x={previewRect.x * ppm}
                          y={previewRect.y * ppm}
                          width={previewRect.w * ppm}
                          height={previewRect.h * ppm}
                          fill="rgba(231,174,89,0.08)"
                          stroke="#E7AE59"
                          strokeWidth={1.5}
                          dash={[6, 4]}
                          cornerRadius={4}
                        />
                        <Text
                          x={previewRect.x * ppm + 6}
                          y={(previewRect.y + previewRect.h) * ppm - 18}
                          text={`${previewRect.w.toFixed(1)} × ${previewRect.h.toFixed(1)}m = ${(previewRect.w * previewRect.h).toFixed(1)} sqm`}
                          fontSize={11}
                          fill="#E7AE59"
                          fontStyle="bold"
                        />
                      </>
                    ) : null}
                    {blocks.map((b) => {
                      const colors = colorsForBlock(b);
                      const selected =
                        selectedBlock &&
                        (b.group_id ?? b.block_id) ===
                          (selectedBlock.group_id ?? selectedBlock.block_id);
                      const overlap =
                        !validateNoOverlaps(
                          blocks.filter((x) => x.block_id !== b.block_id),
                          b,
                        ) || overlapFlash === b.block_id;
                      const gid = b.group_id ?? b.block_id;
                      const movedBlocks = blocks.filter(
                        (bl) => (bl.group_id ?? bl.block_id) === gid,
                      );
                      const wPx = b.width_m * ppm;
                      const hPx = b.length_m * ppm;
                      const center = blockCenterM(b);
                      return (
                        <Group
                          key={b.block_id}
                          ref={(node) => {
                            groupRefs.current[b.block_id] = node;
                          }}
                          x={center.x * ppm}
                          y={center.y * ppm}
                          offsetX={wPx / 2}
                          offsetY={hPx / 2}
                          rotation={b.rotation}
                          draggable={tool === "move"}
                          dragBoundFunc={(pos) => {
                            const minX = wPx / 2;
                            const maxX = canvasWidth * ppm - wPx / 2;
                            const minY = hPx / 2;
                            const maxY = canvasHeight * ppm - hPx / 2;
                            return {
                              x: Math.max(minX, Math.min(maxX, pos.x)),
                              y: Math.max(minY, Math.min(maxY, pos.y)),
                            };
                          }}
                          onDragStart={() => {
                            dragStartRef.current = {
                              starts: Object.fromEntries(
                                movedBlocks.map((bl) => [
                                  bl.block_id,
                                  blockCenterM(bl),
                                ]),
                              ),
                            };
                          }}
                          onDragMove={(e) => {
                            const ref = dragStartRef.current;
                            if (!ref) return;
                            const st = ref.starts[b.block_id];
                            if (!st) return;
                            const rawDx = e.target.x() / ppm - st.x;
                            const rawDy = e.target.y() / ppm - st.y;
                            const others = blocks.filter(
                              (bl) =>
                                !movedBlocks.some(
                                  (m) => m.block_id === bl.block_id,
                                ),
                            );
                            const { dx, dy } = snapDragDeltaMeters(
                              b,
                              st,
                              rawDx,
                              rawDy,
                              others,
                              canvasWidth,
                              canvasHeight,
                              {
                                snapMagnetM: SNAP_TO_BLOCK_METERS,
                                snapGrid: snap,
                                gridSize,
                              },
                            );
                            for (const bl of movedBlocks) {
                              const grp = groupRefs.current[bl.block_id];
                              const s = ref.starts[bl.block_id];
                              if (grp && s) {
                                grp.position({
                                  x: (s.x + dx) * ppm,
                                  y: (s.y + dy) * ppm,
                                });
                              }
                            }
                          }}
                          onDragEnd={(e) => {
                            const ref = dragStartRef.current;
                            dragStartRef.current = null;
                            if (!ref) return;
                            const st = ref.starts[b.block_id];
                            if (!st) return;
                            const rawDx = e.target.x() / ppm - st.x;
                            const rawDy = e.target.y() / ppm - st.y;
                            const others = blocks.filter(
                              (bl) =>
                                !movedBlocks.some(
                                  (m) => m.block_id === bl.block_id,
                                ),
                            );
                            const { dx, dy } = snapDragDeltaMeters(
                              b,
                              st,
                              rawDx,
                              rawDy,
                              others,
                              canvasWidth,
                              canvasHeight,
                              {
                                snapMagnetM: SNAP_TO_BLOCK_METERS,
                                snapGrid: snap,
                                gridSize,
                              },
                            );
                            const nextBlocks = blocks.map((bl) => {
                              if (
                                !movedBlocks.some(
                                  (m) => m.block_id === bl.block_id,
                                )
                              ) {
                                return bl;
                              }
                              const s = ref.starts[bl.block_id]!;
                              return clampBlockToCanvas(
                                {
                                  ...bl,
                                  pos_x: s.x + dx - bl.width_m / 2,
                                  pos_y: s.y + dy - bl.length_m / 2,
                                },
                                canvasWidth,
                                canvasHeight,
                              );
                            });
                            for (const bl of movedBlocks) {
                              const updated = nextBlocks.find(
                                (x) => x.block_id === bl.block_id,
                              )!;
                              const others = nextBlocks.filter(
                                (x) => x.block_id !== bl.block_id,
                              );
                              if (!validateNoOverlaps(others, updated)) {
                                showToast.error({
                                  title: "Overlap",
                                  description: "Move blocked.",
                                });
                                for (const bl2 of movedBlocks) {
                                  const grp = groupRefs.current[bl2.block_id];
                                  const s = ref.starts[bl2.block_id];
                                  if (grp && s) {
                                    grp.position({
                                      x: s.x * ppm,
                                      y: s.y * ppm,
                                    });
                                  }
                                }
                                return;
                              }
                            }
                            pushHistory();
                            setBlocks(nextBlocks);
                          }}
                          onClick={(e) => {
                            e.evt.stopPropagation();
                            setSelectedId(b.block_id);
                          }}
                          onTap={(e) => {
                            e.evt.stopPropagation();
                            setSelectedId(b.block_id);
                          }}
                        >
                          <Rect
                            ref={(node) => {
                              rectRefs.current[b.block_id] = node;
                            }}
                            width={b.width_m * ppm}
                            height={b.length_m * ppm}
                            fill={colors.fill}
                            stroke={
                              overlap
                                ? "#ef4444"
                                : selected
                                  ? "#E7AE59"
                                  : colors.stroke
                            }
                            strokeWidth={selected || overlap ? 2 : 1}
                            cornerRadius={4}
                            dash={overlap ? [4, 4] : undefined}
                          />
                          <Text
                            text={b.unit_data?.code || "new"}
                            x={6}
                            y={6}
                            fontSize={11}
                            fill={colors.text}
                          />
                          <Text
                            text={
                              b.unit_data
                                ? unitDataTypeLabel(b.unit_data)
                                : "Unassigned"
                            }
                            x={6}
                            y={22}
                            fontSize={10}
                            fill={colors.text}
                          />
                          <Text
                            text={`${(b.width_m * b.length_m).toFixed(1)} sqm`}
                            x={6}
                            y={36}
                            fontSize={10}
                            fill={colors.text}
                            opacity={0.65}
                          />
                          {b.unit_id ? (
                            <Text
                              text="✓"
                              x={b.width_m * ppm - 18}
                              y={6}
                              fontSize={12}
                              fill="#059669"
                              fontStyle="bold"
                            />
                          ) : null}
                        </Group>
                      );
                    })}
                    <Transformer
                      ref={transformerRef}
                      rotateEnabled={false}
                      boundBoxFunc={(oldBox, newBox) => {
                        if (
                          newBox.width < MIN_BLOCK_M * ppm ||
                          newBox.height < MIN_BLOCK_M * ppm
                        ) {
                          return oldBox;
                        }
                        return newBox;
                      }}
                      onTransformEnd={(e) => {
                        const node = e.target as Konva.Rect;
                        const id = Object.keys(rectRefs.current).find(
                          (k) => rectRefs.current[k] === node,
                        );
                        if (!id) return;
                        const scaleX = node.scaleX();
                        const scaleY = node.scaleY();
                        const newW = (node.width() * scaleX) / ppm;
                        const newL = (node.height() * scaleY) / ppm;
                        node.scaleX(1);
                        node.scaleY(1);
                        const bl = blocks.find((b) => b.block_id === id);
                        if (!bl) return;
                        let width_m = Math.max(
                          MIN_BLOCK_M,
                          snap ? snapMeters(newW, gridSize) : newW,
                        );
                        let length_m = Math.max(
                          MIN_BLOCK_M,
                          snap ? snapMeters(newL, gridSize) : newL,
                        );
                        let next = { ...bl, width_m, length_m };
                        next = clampBlockToCanvas(
                          next,
                          canvasWidth,
                          canvasHeight,
                        );
                        if (
                          !validateNoOverlaps(
                            blocks.filter((x) => x.block_id !== id),
                            next,
                          )
                        ) {
                          showToast.error({
                            title: "Resize blocked (overlap)",
                          });
                          return;
                        }
                        pushHistory();
                        setBlocks((prev) =>
                          prev.map((b) => (b.block_id === id ? next : b)),
                        );
                      }}
                    />
                  </Layer>
                </Stage>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex min-h-0 w-full shrink-0 flex-col overflow-hidden border-t border-stone-200 bg-white lg:w-80 lg:max-w-xs lg:flex-none lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <h3 className="text-sm font-medium text-stone-900">
              Unit properties
            </h3>
            {selectedBlock && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-md p-1 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-600"
                aria-label="Clear selection"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            <FloorPlanSelectedUnitForm
              selectedBlock={selectedBlock}
              selectedGroupBlocks={selectedGroupBlocks}
              lockTypeAndStatus={lockTypeAndStatus}
              form={form}
              updateGroupUnitData={updateGroupUnitData}
              hourPriceDraftCommitRef={hourPriceDraftCommitRef}
              promoHourPriceDraftCommitRef={promoHourPriceDraftCommitRef}
            />
          </div>

          {selectedBlock && (
            <div className="space-y-2 border-t border-stone-200 bg-white px-4 py-3">
              {pendingCodeMerge ? (
                <div
                  className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-950"
                  role="status"
                >
                  <p className="font-medium">Code matches another unit</p>
                  <p className="mt-1 leading-snug text-amber-900/90">
                    Code &quot;{pendingCodeMerge.code}&quot; is used by{" "}
                    {pendingCodeMerge.otherLabel}
                    {pendingCodeMerge.otherBlockCount > 1
                      ? ` (${pendingCodeMerge.otherBlockCount} blocks)`
                      : ""}
                    . Units combine only when you save. Discard to undo your
                    edits.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2 w-full border-amber-300 bg-white hover:bg-amber-100/60"
                    onClick={discardUnitEdits}
                  >
                    Discard edits
                  </Button>
                </div>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className="w-full border-red-200 text-red-600 hover:bg-red-50"
                disabled={deletePending}
                onClick={() => void deleteSelected()}
              >
                {deletePending ? "Deleting…" : "Delete block"}
              </Button>
              <Button
                type="button"
                className="w-full bg-[#E7AE59] text-white hover:bg-[#D49A42]"
                disabled={
                  !form.code.trim() ||
                  !form.name.trim() ||
                  form.unitTypeId == null ||
                  form.unitTypeId <= 0 ||
                  hasOverlaps
                }
                onClick={() => void handleSaveUnit()}
              >
                {pendingCodeMerge ? "Save & combine units" : "Save unit"}
              </Button>
            </div>
          )}
        </aside>
      </div>

      <FloorPlanStatusBar
        blocksCount={blocks.length}
        savedUnitGroups={savedUnitGroups}
        unsavedBlocks={unsavedBlocks}
        hasOverlaps={hasOverlaps}
        overlapCount={overlapCount}
      />
    </div>
  );
}
