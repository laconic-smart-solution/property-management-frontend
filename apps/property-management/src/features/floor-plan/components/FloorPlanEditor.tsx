import {
  Button,
  Checkbox,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  showToast,
} from "@repo/ui";
import Konva from "konva";
import { MousePointer2, X } from "lucide-react";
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
  Circle,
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
  TYPE_CATEGORY_HINT,
  UNIT_TYPE_COLORS,
} from "../floor-plan.constants";
import type {
  BlockData,
  BlockUnitData,
  EditorTool,
  LayoutJSON,
  UnitCategory,
  UnitPayload,
  UnitStatus,
  UnitType,
} from "../floor-plan.types";
import { cn } from "@property-management/lib/cn";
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

function newId(): string {
  return crypto.randomUUID();
}

function emptyUnitData(): BlockUnitData {
  return {
    code: "",
    name: "",
    type: "HOT_DESK",
    category: "WORK",
    capacity: 1,
    is_reservable: false,
    is_bookable: false,
    need_approval: false,
    status: "AVAILABLE",
  };
}

function colorsForBlock(b: BlockData) {
  const t = b.unit_data?.type;
  if (t) return UNIT_TYPE_COLORS[t];
  return DEFAULT_BLOCK_COLOR;
}

function typeLabel(t: UnitType): string {
  return t.replaceAll("_", " ");
}

/** Center of block in meters (rotation pivot). */
function blockCenterM(b: BlockData): { x: number; y: number } {
  return {
    x: b.pos_x + b.width_m / 2,
    y: b.pos_y + b.length_m / 2,
  };
}

function categoryLabel(c: UnitCategory): string {
  return c.charAt(0) + c.slice(1).toLowerCase();
}

function statusLabel(s: UnitStatus): string {
  return s.charAt(0) + s.slice(1).toLowerCase();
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
}

export function FloorPlanEditor({
  canvasWidth,
  canvasHeight,
  initialLayout,
  gridSize = 1,
  onSaveLayout,
  onSaveUnit,
}: FloorPlanEditorProps) {
  const stageViewportRef = useRef<HTMLDivElement>(null);
  /** Shrinks the canvas to fit the viewport (no scroll). */
  const [fitScale, setFitScale] = useState(1);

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

  const ppm = PIXELS_PER_METER * fitScale;
  const stageW = canvasWidth * ppm;
  const stageH = canvasHeight * ppm;

  const [blocks, setBlocks] = useState<BlockData[]>(() => {
    if (initialLayout?.blocks?.length) {
      return initialLayout.blocks;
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
  const [savedCodes, setSavedCodes] = useState<Set<string>>(() => new Set());
  const [overlapFlash, setOverlapFlash] = useState<string | null>(null);

  const stageRef = useRef<Konva.Stage | null>(null);
  const rectRefs = useRef<Record<string, Konva.Rect | null>>({});
  const groupRefs = useRef<Record<string, Konva.Group | null>>({});
  const dragStartRef = useRef<{
    starts: Record<string, { x: number; y: number }>;
  } | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const rotationSliderPushedRef = useRef(false);

  const pastRef = useRef<BlockData[][]>([]);
  const futureRef = useRef<BlockData[][]>([]);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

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

  const selectedGroupBlocks = useMemo(() => {
    if (!selectedBlock) return [];
    const gid = selectedBlock.group_id ?? selectedBlock.block_id;
    return blocks.filter((b) => (b.group_id ?? b.block_id) === gid);
  }, [blocks, selectedBlock]);

  const overlapCount = useMemo(() => countOverlaps(blocks), [blocks]);
  const hasOverlaps = overlapCount > 0;

  const savedUnitGroups = useMemo(() => {
    const g = new Set<string>();
    for (const b of blocks) {
      if (b.unit_id) g.add(b.group_id ?? b.block_id);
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

  function deleteSelected() {
    if (!selectedBlock) return;
    pushHistory();
    const gid = selectedBlock.group_id ?? selectedBlock.block_id;
    const inGroup = blocks.filter((b) => (b.group_id ?? b.block_id) === gid);
    if (inGroup.length > 1) {
      const ok = window.confirm(
        `Remove this block from the unit shape? (${inGroup.length} blocks in group)`,
      );
      if (!ok) return;
    }
    setBlocks((prev) => prev.filter((b) => b.block_id !== selectedId));
    setSelectedId(null);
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
    setBlocks((prev) => [...prev, c2]);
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

  async function handleSaveUnit() {
    if (!selectedBlock || !selectedGroupBlocks.length) return;
    const primary = selectedGroupBlocks[0]!;
    const ud = primary.unit_data ?? emptyUnitData();
    if (!ud.code.trim() || !ud.name.trim()) {
      showToast.error({
        title: "Missing fields",
        description: "Code and name are required to save a unit.",
      });
      return;
    }
    if (savedCodes.has(ud.code.trim()) && !primary.unit_id) {
      showToast.error({
        title: "Duplicate code",
        description: `Code “${ud.code}” is already used in this session.`,
      });
      return;
    }
    if (hasOverlaps) {
      showToast.error({ title: "Fix overlaps before saving units" });
      return;
    }

    const gid = primary.group_id ?? primary.block_id;
    const groupBlocks = blocks.filter(
      (b) => (b.group_id ?? b.block_id) === (gid ?? ""),
    );
    let total = 0;
    for (const b of groupBlocks) {
      total += b.width_m * b.length_m;
    }

    const existingUnitId = (() => {
      const raw = primary.unit_id;
      if (!raw || raw.startsWith("local-")) return undefined;
      const n = Number(raw);
      return Number.isFinite(n) ? n : undefined;
    })();

    const payload: UnitPayload = {
      code: ud.code.trim(),
      name: ud.name.trim(),
      type: ud.type,
      category: ud.category,
      capacity: ud.capacity,
      total_area_sqm: total,
      is_reservable: ud.is_reservable,
      is_bookable: ud.is_bookable,
      need_approval: ud.need_approval,
      status: ud.status,
      existing_unit_id: existingUnitId,
      blocks: groupBlocks.map((b) => ({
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
          : existingUnitId != null
            ? String(existingUnitId)
            : `local-${newId()}`;
      nextBlocks = blocks.map((b) => {
        if (!groupBlocks.some((g) => g.block_id === b.block_id)) return b;
        return {
          ...b,
          unit_id: uid,
          unit_data: { ...(b.unit_data ?? ud) },
        };
      });
    } catch {
      /* mutation / global handler shows errors */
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
    setSavedCodes((prev) => new Set(prev).add(ud.code.trim()));
  }

  function updateGroupUnitData(patch: Partial<BlockUnitData>) {
    if (!selectedBlock) return;
    const gid = selectedBlock.group_id ?? selectedBlock.block_id;
    setBlocks((prev) =>
      prev.map((b) => {
        if ((b.group_id ?? b.block_id) !== gid) return b;
        const base = b.unit_data ?? emptyUnitData();
        const next = { ...base, ...patch };
        if (patch.type) {
          next.category = TYPE_CATEGORY_HINT[patch.type] ?? next.category;
        }
        return { ...b, unit_data: next };
      }),
    );
  }

  function applyGroupRotation(deg: number) {
    if (!selectedBlock) return;
    const next = normalizeRotationDeg(deg);
    const gid = selectedBlock.group_id ?? selectedBlock.block_id;
    setBlocks((prev) =>
      prev.map((b) =>
        (b.group_id ?? b.block_id) === gid ? { ...b, rotation: next } : b,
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.ctrlKey || e.metaKey;
      if (meta && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undoRef.current();
        return;
      }
      if (meta && (e.key === "y" || (e.key === "z" && e.shiftKey))) {
        e.preventDefault();
        redoRef.current();
        return;
      }
      if (meta && e.key === "s") {
        e.preventDefault();
        void handleSaveUnitRef.current();
        return;
      }
      if (e.key === "v" || e.key === "V") setTool("select");
      if (e.key === "r" || e.key === "R") setTool("draw");
      if (e.key === "g" || e.key === "G") setSnap((s) => !s);
      if (e.key === "o" || e.key === "O") cycleRotationRef.current();
      if (e.key === "Escape") {
        setSelectedId(null);
        setDrawStart(null);
        setDrawCurrent(null);
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedIdRef.current) deleteSelectedRef.current();
      }
      if (meta && e.key === "d" && selectedIdRef.current) {
        e.preventDefault();
        duplicateSelectedRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
          stroke={bold ? "rgba(87,83,78,0.45)" : "rgba(87,83,78,0.22)"}
          strokeWidth={bold ? 1.25 : 0.75}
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
          stroke={bold ? "rgba(87,83,78,0.45)" : "rgba(87,83,78,0.22)"}
          strokeWidth={bold ? 1.25 : 0.75}
          listening={false}
        />,
      );
    }
    return lines;
  }, [canvasWidth, canvasHeight, gridSize, ppm, stageH, stageW]);

  const gridDots = useMemo(() => {
    const dots: ReactElement[] = [];
    const nx = Math.ceil(canvasWidth / gridSize) + 1;
    const ny = Math.ceil(canvasHeight / gridSize) + 1;
    for (let xi = 0; xi < nx; xi++) {
      for (let yi = 0; yi < ny; yi++) {
        const x = xi * gridSize * ppm;
        const y = yi * gridSize * ppm;
        if (x > stageW + 0.01 || y > stageH + 0.01) continue;
        dots.push(
          <Circle
            key={`dot-${xi}-${yi}`}
            x={x}
            y={y}
            radius={0.85}
            fill="rgba(87,83,78,0.28)"
            listening={false}
          />,
        );
      }
    }
    return dots;
  }, [canvasWidth, canvasHeight, gridSize, ppm, stageH, stageW]);

  const cellPx = gridSize * ppm;

  const ud =
    selectedGroupBlocks.find((b) => b.unit_data)?.unit_data ??
    selectedGroupBlocks[0]?.unit_data ??
    null;
  const form = ud ?? emptyUnitData();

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
      />

      <FloorPlanTypeLegend />

      <div className="flex h-[min(70vh,720px)] min-h-[280px] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white lg:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div className="ml-7 flex h-5 shrink-0 border-b border-stone-200 bg-stone-50">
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

            <div className="flex min-h-0 flex-1">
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
                className="relative min-h-0 min-w-0 flex-1 overflow-hidden"
              >
                <Stage
                  width={stageW}
                  height={stageH}
                  ref={stageRef}
                  onMouseMove={handleStageMouseMove}
                  onMouseUp={handleStageMouseUp}
                  className="bg-[#e8e7e4]"
                >
                  <Layer listening={false}>
                    {gridLines}
                    {gridDots}
                  </Layer>
                  <Layer>
                    <Rect
                      name="floor-bg"
                      width={stageW}
                      height={stageH}
                      fill="#e8e7e4"
                      onMouseDown={handleStageMouseDown}
                    />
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
                          draggable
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
                                ? typeLabel(b.unit_data.type)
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

        <aside className="flex min-h-0 w-full shrink-0 flex-col border-t border-stone-200 bg-white lg:w-80 lg:border-l lg:border-t-0">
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
            {!selectedBlock ? (
              <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
                <div className="flex size-12 items-center justify-center rounded-xl bg-stone-100">
                  <MousePointer2 className="size-5 text-stone-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-stone-700">
                    No block selected
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    Click a block to edit, or drag blocks to move them. Use{" "}
                    <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
                      R
                    </kbd>{" "}
                    to draw a new one.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-0">
                <div className="space-y-3 px-4 py-4">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                    Identity
                  </p>
                  <div className="space-y-1">
                    <Label htmlFor="fp-code" className="text-xs">
                      Code
                    </Label>
                    <Input
                      id="fp-code"
                      value={form.code}
                      placeholder="e.g. 3A-01"
                      onChange={(e) =>
                        updateGroupUnitData({ code: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="fp-name" className="text-xs">
                      Name
                    </Label>
                    <Input
                      id="fp-name"
                      value={form.name}
                      placeholder="e.g. Corner Desk"
                      onChange={(e) =>
                        updateGroupUnitData({ name: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="mx-4 border-t border-stone-100" />

                <div className="space-y-3 px-4 py-4">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                    Classification
                  </p>
                  <div className="space-y-1">
                    <Label className="text-xs">Type</Label>
                    <Select
                      value={form.type}
                      onValueChange={(v) =>
                        updateGroupUnitData({ type: v as UnitType })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block size-2.5 rounded-sm"
                            style={{
                              backgroundColor:
                                UNIT_TYPE_COLORS[form.type]?.stroke,
                            }}
                          />
                          <SelectValue />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        {(
                          [
                            "HOT_DESK",
                            "DEDICATED_DESK",
                            "MEETING_ROOM",
                            "PRIVATE_OFFICE",
                            "EVENT_SPACE",
                            "PHONE_BOOTH",
                          ] as const
                        ).map((t) => (
                          <SelectItem key={t} value={t}>
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-block size-2.5 rounded-sm"
                                style={{
                                  backgroundColor: UNIT_TYPE_COLORS[t]?.stroke,
                                }}
                              />
                              {typeLabel(t)}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(v) =>
                        updateGroupUnitData({ category: v as UnitCategory })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(["WORK", "MEETING", "EVENT", "SUPPORT"] as const).map(
                          (c) => (
                            <SelectItem key={c} value={c}>
                              {categoryLabel(c)}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="fp-cap" className="text-xs">
                      Capacity
                    </Label>
                    <Input
                      id="fp-cap"
                      type="number"
                      min={1}
                      value={form.capacity}
                      onChange={(e) =>
                        updateGroupUnitData({
                          capacity: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                    />
                  </div>
                </div>

                <div className="mx-4 border-t border-stone-100" />

                <div className="space-y-3 px-4 py-4">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                    Options
                  </p>
                  <div className="flex flex-col gap-2.5">
                    <label className="flex items-center gap-2.5 text-sm text-stone-700">
                      <Checkbox
                        checked={form.is_reservable}
                        onCheckedChange={(v) =>
                          updateGroupUnitData({ is_reservable: v === true })
                        }
                      />
                      Reservable
                    </label>
                    <label className="flex items-center gap-2.5 text-sm text-stone-700">
                      <Checkbox
                        checked={form.is_bookable}
                        onCheckedChange={(v) =>
                          updateGroupUnitData({ is_bookable: v === true })
                        }
                      />
                      Bookable
                    </label>
                    <label className="flex items-center gap-2.5 text-sm text-stone-700">
                      <Checkbox
                        checked={form.need_approval}
                        onCheckedChange={(v) =>
                          updateGroupUnitData({ need_approval: v === true })
                        }
                      />
                      Needs approval
                    </label>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Status</Label>
                    <Select
                      value={form.status}
                      onValueChange={(v) =>
                        updateGroupUnitData({ status: v as UnitStatus })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(
                          ["AVAILABLE", "MAINTENANCE", "DISABLED"] as const
                        ).map((s) => (
                          <SelectItem key={s} value={s}>
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "inline-block size-2 rounded-full",
                                  {
                                    "bg-teal-500": s === "AVAILABLE",
                                    "bg-orange-500": s === "MAINTENANCE",
                                    "bg-red-500": s === "DISABLED",
                                  },
                                )}
                              />
                              {statusLabel(s)}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="mx-4 border-t border-stone-100" />

                <div className="space-y-2 px-4 py-4">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                    Dimensions
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-stone-50 px-3 py-2">
                      <p className="text-[10px] text-stone-400">Blocks</p>
                      <p className="text-sm font-medium text-stone-800">
                        {selectedGroupBlocks.length}
                      </p>
                    </div>
                    <div className="rounded-lg bg-stone-50 px-3 py-2">
                      <p className="text-[10px] text-stone-400">Total area</p>
                      <p className="text-sm font-medium text-stone-800">
                        {selectedGroupBlocks
                          .reduce((a, b) => a + b.width_m * b.length_m, 0)
                          .toFixed(1)}{" "}
                        sqm
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {selectedBlock && (
            <div className="space-y-2 border-t border-stone-200 bg-white px-4 py-3">
              <Button
                type="button"
                variant="outline"
                className="w-full border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => void deleteSelected()}
              >
                Delete block
              </Button>
              <Button
                type="button"
                className="w-full bg-[#E7AE59] text-white hover:bg-[#D49A42]"
                disabled={!form.code.trim() || !form.name.trim() || hasOverlaps}
                onClick={() => void handleSaveUnit()}
              >
                Save unit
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
