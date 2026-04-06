# Prompt: Floor plan unit editor — visual block layout tool

## Overview

A self-contained visual editor where admins define floor layouts by drawing, positioning, and arranging rectangular blocks on a canvas. Each block represents a unit. The editor accepts canvas dimensions as input, outputs layout JSON and unit data on save.

**This feature is independent** — it does not depend on other modules. It is a standalone component that receives props (canvas width, height) and emits data (layout JSON, unit list).

---

## Recommended library

Use **Konva.js** with **react-konva** for the canvas editor.

Why Konva:
- Built-in rectangle drawing, drag-and-drop, and resize (Transformer)
- Snap-to-grid is straightforward with `dragBoundFunc`
- Overlap/collision detection using `Konva.Util.haveIntersection()`
- Built-in `stage.toJSON()` / `Konva.Node.create(json)` for saving and loading layouts
- Lightweight — no heavy dependencies
- Well-documented, actively maintained

```bash
npm install konva react-konva
```

---

## Component interface

```tsx
interface FloorPlanEditorProps {
  canvasWidth: number;       // floor width in meters (e.g., 30)
  canvasHeight: number;      // floor height in meters (e.g., 20)
  initialLayout?: LayoutJSON; // optional — load existing layout for editing
  gridSize?: number;         // meters per grid cell (default: 1)
  onSaveLayout: (layout: LayoutJSON) => void;
  onSaveUnit: (unit: UnitPayload) => void;
}
```

---

## Data structures

### Layout JSON (stored as-is, the full floor state)

```typescript
interface LayoutJSON {
  canvas: {
    width_m: number;
    height_m: number;
    grid_size: number;       // meters per grid cell
  };
  blocks: BlockData[];
}

interface BlockData {
  block_id: string;          // uuid
  unit_id: string | null;    // null until unit is saved
  pos_x: number;             // x position in meters
  pos_y: number;             // y position in meters
  width_m: number;           // block width in meters
  length_m: number;          // block length in meters
  rotation: number;          // 0, 90, 180, 270
  color: string;             // hex color for visual grouping

  // Unit metadata (filled by admin before saving as unit)
  unit_data: {
    code: string;
    name: string;
    type: UnitType;
    category: UnitCategory;
    capacity: number;
    is_reservable: boolean;
    is_bookable: boolean;
    need_approval: boolean;
    status: UnitStatus;
  } | null;

  // Composite shape support
  group_id: string | null;   // blocks sharing a group_id form one unit shape
  parent_block_id: string | null;
  attach_edge: "TOP" | "RIGHT" | "BOTTOM" | "LEFT" | null;
  attach_offset: number | null;
}
```

### Unit payload (emitted on unit save)

```typescript
interface UnitPayload {
  code: string;
  name: string;
  type: UnitType;
  category: UnitCategory;
  capacity: number;
  total_area_sqm: number;    // auto-calculated from blocks
  is_reservable: boolean;
  is_bookable: boolean;
  need_approval: boolean;
  status: UnitStatus;
  blocks: {
    block_id: string;
    pos_x: number;
    pos_y: number;
    width_m: number;
    length_m: number;
    rotation: number;
    parent_block_id: string | null;
    attach_edge: string | null;
    attach_offset: number | null;
  }[];
}

// Enums (same as ERD)

type UnitType =
  | "HOT_DESK"
  | "DEDICATED_DESK"
  | "MEETING_ROOM"
  | "PRIVATE_OFFICE"
  | "EVENT_SPACE"
  | "PHONE_BOOTH";

type UnitCategory = "WORK" | "MEETING" | "EVENT" | "SUPPORT";

type UnitStatus = "AVAILABLE" | "MAINTENANCE" | "DISABLED";
```

---

## Color system for unit types

Each unit type has a consistent color used for blocks on the canvas:

```typescript
const UNIT_TYPE_COLORS: Record<UnitType, { fill: string; stroke: string; text: string }> = {
  HOT_DESK:       { fill: "#FDF6EB", stroke: "#E7AE59", text: "#8B6520" },
  DEDICATED_DESK: { fill: "#EEF2FF", stroke: "#6366F1", text: "#3730A3" },
  MEETING_ROOM:   { fill: "#F5F3FF", stroke: "#8B5CF6", text: "#5B21B6" },
  PRIVATE_OFFICE: { fill: "#F0FDFA", stroke: "#0D9488", text: "#115E59" },
  EVENT_SPACE:    { fill: "#FDF2F8", stroke: "#EC4899", text: "#9D174D" },
  PHONE_BOOTH:    { fill: "#F5F5F4", stroke: "#A8A29E", text: "#44403C" },
};

// Default color for new blocks (before unit type is assigned)
const DEFAULT_BLOCK_COLOR = { fill: "#F5F5F4", stroke: "#D6D3D1", text: "#78716C" };
```

---

## UI layout

```
┌──────────────────────────────────────────────────────────────────────┐
│  Toolbar                                                             │
│  [Select] [Draw] [Extend] [Rotate] │ [Snap ✓] │ [Zoom -] 100% [+] │
├──────────────────────────────────────────┬───────────────────────────┤
│                                          │                           │
│                                          │  Properties panel         │
│         Canvas                           │                           │
│         (Konva Stage)                    │  (shows when block        │
│                                          │   is selected)            │
│                                          │                           │
│                                          │  [Save unit] button       │
│                                          │                           │
├──────────────────────────────────────────┴───────────────────────────┤
│  Status bar: cursor position │ block count │ overlap warnings        │
├──────────────────────────────────────────────────────────────────────┤
│  [Save layout]                                                       │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Toolbar

### Tools

| Tool     | Icon        | Behavior                                                                 |
| -------- | ----------- | ------------------------------------------------------------------------ |
| Select   | Arrow/cursor| Click to select a block. Drag to move. Click empty space to deselect.    |
| Draw     | Rectangle   | Click and drag on canvas to draw a new rectangular block.                |
| Extend   | Plus-square | Select an existing block first. Then draw a new block snapped to its edge to form a composite shape. New block auto-links via group_id and parent_block_id. |
| Rotate   | RotateCw    | Click a selected block to cycle rotation: 0 → 90 → 180 → 270 → 0.     |

### Controls

| Control       | Behavior                                                          |
| ------------- | ----------------------------------------------------------------- |
| Snap to grid  | Checkbox toggle. When on, blocks snap to grid cells during draw, drag, and resize. Use Konva `dragBoundFunc` to snap coordinates to nearest `gridSize` increment. |
| Zoom in/out   | Scale the Konva Stage. Show current zoom %. Range: 50%–200%.      |
| Undo          | Ctrl+Z. Maintain a history stack of layout states. Pop last state on undo. |
| Redo          | Ctrl+Shift+Z or Ctrl+Y. Push forward in history stack.            |

---

## Canvas

### Setup

```tsx
// Convert meters to pixels for rendering
const PIXELS_PER_METER = 30; // adjustable, or calculate to fit container

<Stage
  width={canvasWidth * PIXELS_PER_METER}
  height={canvasHeight * PIXELS_PER_METER}
  scaleX={zoom}
  scaleY={zoom}
>
  {/* Grid layer */}
  <Layer listening={false}>
    {/* Draw grid lines */}
  </Layer>

  {/* Blocks layer */}
  <Layer>
    {blocks.map(block => (
      <BlockShape key={block.block_id} block={block} />
    ))}
    <Transformer ref={transformerRef} />
  </Layer>
</Stage>
```

### Grid rendering

- Draw thin lines (0.5px, low opacity) at every `gridSize` interval
- Bolder lines every 5 or 10 cells for visual reference
- Show meter markings on top and left edges (ruler-style)

### Block rendering (Konva Rect + Text)

Each block renders as:

```tsx
<Group
  x={block.pos_x * PIXELS_PER_METER}
  y={block.pos_y * PIXELS_PER_METER}
  rotation={block.rotation}
  draggable={tool === "select"}
  onDragEnd={handleDragEnd}
  onClick={handleSelect}
>
  <Rect
    width={block.width_m * PIXELS_PER_METER}
    height={block.length_m * PIXELS_PER_METER}
    fill={colors.fill}
    stroke={isSelected ? "#E7AE59" : colors.stroke}
    strokeWidth={isSelected ? 2 : 1}
    cornerRadius={4}
  />
  <Text text={block.unit_data?.code || "new"} fill={colors.text} fontSize={12} />
  <Text text={typeLabel} fill={colors.text} fontSize={10} y={16} />
  <Text text={areaSqm + " sqm"} fill={colors.text} fontSize={10} y={30} opacity={0.6} />
</Group>
```

### Composite shapes (grouped blocks)

Blocks sharing a `group_id` form one visual unit:
- Render a faint outline around the entire group bounding box
- Internal shared edges between blocks in the same group are drawn with reduced opacity or hidden
- When selecting any block in a group, highlight all blocks in that group
- When dragging, move all blocks in the group together

---

## Drawing flow

### Draw a single block

1. Admin selects **Draw** tool
2. Clicks and drags on canvas
3. A dashed rectangle preview follows the cursor with live dimensions shown (e.g., "4m × 3m = 12 sqm")
4. On mouse release:
   - Snap final coordinates to grid (if snap is on)
   - Minimum size: 1m × 1m
   - Run **overlap validation** against all existing blocks
   - If valid: create new `BlockData` with generated `block_id`, `group_id = block_id` (it is its own group), `parent_block_id = null`, `unit_data = null`, default color
   - If overlapping: show warning, block is not created
5. Block appears on canvas in default gray color (no unit type assigned yet)
6. Properties panel opens for the new block

### Extend an existing block (composite shape)

1. Admin selects an existing block on canvas
2. Clicks **Extend** tool
3. The selected block's edges highlight — admin hovers to pick which edge to extend from
4. Admin clicks an edge, then drags outward to draw the extension
5. On release:
   - New block is created with:
     - `group_id` = same as the selected block's `group_id`
     - `parent_block_id` = selected block's `block_id`
     - `attach_edge` = the edge that was clicked (TOP/RIGHT/BOTTOM/LEFT)
     - `attach_offset` = calculated from where along the edge the admin started drawing
     - `pos_x`, `pos_y` = auto-calculated from parent position + edge + offset
   - Run overlap validation
   - If valid: block is added to the group
   - If overlapping: show warning, extension is not created
6. Both blocks now render as one visual unit with shared coloring

---

## Resize

When a block is selected, Konva `Transformer` provides resize handles at corners and edges.

On resize:
- Snap dimensions to grid if snap is on
- Enforce minimum 1m × 1m
- Run overlap validation after resize
- If resize causes overlap: revert to previous size, show warning
- Update `width_m` and `length_m` in block data
- Recalculate display area

---

## Overlap validation

This is critical — units cannot occupy the same physical space.

### Detection logic

Use Konva's built-in `Konva.Util.haveIntersection(r1, r2)` or implement:

```typescript
function isOverlapping(blockA: BlockData, blockB: BlockData): boolean {
  // Skip blocks in the same group (composite shape blocks can share edges)
  if (blockA.group_id === blockB.group_id) return false;

  const a = getBlockBounds(blockA); // { x, y, width, height } in meters
  const b = getBlockBounds(blockB);

  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}

function validateNoOverlaps(blocks: BlockData[], targetBlock: BlockData): boolean {
  return !blocks.some(
    (b) => b.block_id !== targetBlock.block_id && isOverlapping(targetBlock, b)
  );
}
```

### When to validate

- After drawing a new block
- After dragging a block to a new position
- After resizing a block
- After extending a composite shape
- Before saving layout

### Overlap feedback

- The overlapping block flashes red border briefly
- A warning message appears in the status bar: "Block overlaps with [code]. Reposition to save."
- The save layout button is disabled while any overlaps exist
- Overlapping blocks get a red dashed border until resolved

---

## Properties panel

Appears on the right side when a block (or block group) is selected.

### Panel content

```
┌─────────────────────────┐
│ Unit properties          │
│                          │
│ Code     [________]      │
│ Name     [________]      │
│                          │
│ Type     [▾ Hot desk  ]  │
│ Category [▾ Work      ]  │
│ Capacity [___]           │
│                          │
│ ☐ Reservable             │
│ ☐ Bookable               │
│ ☐ Needs approval         │
│                          │
│ Status   [▾ Available ]  │
│                          │
│ ── Dimensions ────────── │
│ Width     4m   (display) │
│ Length    3m   (display) │
│ Area      12 sqm (auto) │
│ Blocks    1     (count) │
│                          │
│ [Delete block]           │
│ [Save unit ✓]            │
└─────────────────────────┘
```

### Field behavior

- **Code, Name**: Text input — required before saving as unit
- **Type**: Dropdown of UnitType enum. On change, block color updates immediately on canvas
- **Category**: Dropdown of UnitCategory. Auto-suggest based on type selection (e.g., MEETING_ROOM → MEETING)
- **Capacity**: Number input, min 1
- **Reservable / Bookable / Needs approval**: Toggle switches
- **Status**: Dropdown of UnitStatus
- **Dimensions section**: Read-only display
  - For single blocks: shows width × length = area
  - For composite (grouped blocks): shows total area as sum of all block areas, and block count
- **Delete block**: Removes the block from canvas. If it is part of a group and is the anchor, reassign parent references or delete entire group (confirm with admin)
- **Save unit button**: Validates required fields (code, name, type), then calls `onSaveUnit(unitPayload)` with block data and unit metadata

---

## Save flows

### Save unit (per block/group)

Triggered by clicking "Save unit" in the properties panel.

1. Validate required fields: code, name, type, category
2. Validate no overlaps for this block/group
3. Build `UnitPayload`:
   - Collect all blocks with the same `group_id`
   - Calculate `total_area_sqm` = sum of `(width_m × length_m)` for all blocks in group
   - Include block positions and attachment data
4. Call `onSaveUnit(payload)`
5. Mark block as "saved" — update `unit_id` in block data
6. Show success toast: "Unit [code] created"
7. Block on canvas gets a small checkmark indicator showing it has been saved

### Save layout (entire floor)

Triggered by clicking "Save layout" button at the bottom.

1. Validate no overlaps exist across entire canvas
2. Build `LayoutJSON` with current canvas config and all blocks
3. Call `onSaveLayout(layoutJSON)`
4. Show success toast: "Floor layout saved"

### Loading a saved layout

When `initialLayout` prop is provided:

1. Set canvas dimensions from `layout.canvas`
2. Recreate all blocks from `layout.blocks`
3. Restore positions, dimensions, colors, groupings
4. Saved units (where `unit_id !== null`) show with their assigned type colors
5. Unsaved blocks show in default gray

---

## Keyboard shortcuts

| Shortcut       | Action                              |
| -------------- | ----------------------------------- |
| V              | Switch to Select tool               |
| R              | Switch to Draw (Rectangle) tool     |
| E              | Switch to Extend tool               |
| Delete / Backspace | Delete selected block            |
| Ctrl + Z       | Undo                                |
| Ctrl + Shift + Z | Redo                              |
| Ctrl + S       | Save layout                         |
| Ctrl + D       | Duplicate selected block            |
| Escape         | Deselect / cancel current action    |
| G              | Toggle snap to grid                 |

---

## Status bar

Bottom bar showing real-time info:

```
Cursor: (12.5m, 8.0m)  │  Blocks: 14  │  Saved units: 11  │  Unsaved: 3  │  ⚠ 0 overlaps
```

- **Cursor position**: Current mouse position in meters on the canvas
- **Blocks**: Total block count
- **Saved units**: Blocks/groups that have been saved as units
- **Unsaved**: Blocks that have not been saved yet (shown in default gray)
- **Overlaps**: Warning count — if > 0, show in red with warning icon

---

## Edge cases to handle

| Scenario                                  | Behavior                                                          |
| ----------------------------------------- | ----------------------------------------------------------------- |
| Block drawn outside canvas bounds         | Clamp to canvas edges. Block cannot extend beyond canvas width/height. |
| Block smaller than 1m × 1m               | Reject. Show "Minimum size is 1m × 1m".                          |
| Deleting anchor block of a composite      | Prompt: "This will delete the entire unit group (N blocks). Continue?" |
| Deleting a child block from composite     | Remove that block only. Recalculate group area. If only anchor remains, convert back to single block (group_id stays, just one block). |
| Saving unit without code or name          | Disable save button. Show inline validation: "Code is required". |
| Duplicate unit codes                       | Warn on save: "Code [X] already exists. Use a different code."   |
| Canvas resize after blocks are placed     | Warn if any blocks would be outside new bounds. Offer to reposition or reject resize. |
| Loading layout with missing block refs    | Skip orphaned blocks, log warning. Render what is valid.          |

---

## Summary

**Input:**
- `canvasWidth` (meters)
- `canvasHeight` (meters)
- `initialLayout` (optional JSON to load existing layout)

**Output:**
- `onSaveLayout(LayoutJSON)` — saves the entire floor layout as JSON
- `onSaveUnit(UnitPayload)` — saves a single unit with its block geometry

**Library:** Konva.js + react-konva

**Key features:**
- Grid-based canvas with snap
- Draw rectangular blocks
- Extend blocks into composite shapes (L, T, U shapes)
- Drag, resize, rotate blocks
- Overlap validation with visual feedback
- Properties panel for assigning unit metadata
- Save individual units or entire layout
- Load and edit existing layouts from JSON
- Undo/redo with history stack
- Keyboard shortcuts for power users
