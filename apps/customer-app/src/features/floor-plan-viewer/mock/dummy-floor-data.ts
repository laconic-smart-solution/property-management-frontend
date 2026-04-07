import type {
  BlockData,
  BlockUnitData,
  LayoutJSON,
  UnitCategory,
  UnitType,
} from "@property-management/features/floor-plan/floor-plan.types";
import { buildDaySlots } from "../lib/slots";
import type { UnitAvailability } from "../types";

const AMENITY_POOL = [
  "Wi-Fi",
  "Whiteboard",
  "TV screen",
  "Video conferencing",
  "Projector",
  "Sound system",
  "Power outlets",
  "Standing desk",
  "Monitor",
  "Printer",
  "Locker",
  "AC control",
  "Soundproof",
  "Mic",
  "Stage area",
  "Kitchen access",
] as const;

const HOURS_ALL = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

function pickAmenities(seed: number): string[] {
  const n = 3 + (seed % 4);
  return AMENITY_POOL.filter((_, i) => (i + seed * 7) % AMENITY_POOL.length < n);
}

function unitData(
  code: string,
  name: string,
  type: UnitType,
  category: UnitCategory,
  capacity: number,
  opts?: { bookable?: boolean; needApproval?: boolean },
): BlockUnitData {
  return {
    code,
    name,
    type,
    category,
    capacity,
    is_reservable: opts?.bookable !== false,
    is_bookable: opts?.bookable !== false,
    need_approval: opts?.needApproval ?? false,
    status: "AVAILABLE",
  };
}

function block(
  block_id: string,
  unit_id: string | null,
  pos_x: number,
  pos_y: number,
  width_m: number,
  length_m: number,
  unit_data: BlockUnitData | null,
  group_id: string | null,
): BlockData {
  return {
    block_id,
    unit_id,
    pos_x,
    pos_y,
    width_m,
    length_m,
    rotation: 0,
    color: "#e7e5e4",
    unit_data,
    group_id,
    parent_block_id: null,
    attach_edge: null,
    attach_offset: null,
  };
}

function canvas(w: number, h: number, grid = 1): LayoutJSON["canvas"] {
  return { width_m: w, height_m: h, grid_size: grid };
}

export type DemoFloor = {
  id: string;
  floorTitle: string;
  floorSubtitle: string;
  layout: LayoutJSON;
  availability: UnitAvailability[];
};

function availability(
  unit_id: string,
  status: UnitAvailability["status"],
  price: number,
  slots: ReturnType<typeof buildDaySlots>,
  seed: number,
  extra?: Partial<UnitAvailability>,
): UnitAvailability {
  return {
    unit_id,
    status,
    available_slots: slots,
    price_per_hour: price,
    amenities: pickAmenities(seed),
    images: [],
    ...extra,
  };
}

/** Floor 1 — ground: hot desks, event, phone booths, reception */
export function buildFloor1(): DemoFloor {
  const u = unitData;
  const hd1 = u("HD-1A", "Hot Desk Zone A", "HOT_DESK", "WORK", 24);
  const hd2 = u("HD-1B", "Hot Desk Zone B", "HOT_DESK", "WORK", 20);
  const ev = u("EV-01", "Town Hall", "EVENT_SPACE", "EVENT", 80, { needApproval: true });
  const reception = u("REC", "Reception", "HOT_DESK", "WORK", 0, { bookable: false });

  const gHd1 = "grp-hd1";
  const gHd2 = "grp-hd2";
  const blocks: BlockData[] = [
    block("f1-b1", "u-hd1", 0.5, 0.5, 5, 3.5, hd1, gHd1),
    block("f1-b2", "u-hd1", 5.5, 0.5, 5, 3.5, hd1, gHd1),
    block("f1-b3", "u-hd2", 0.5, 4.5, 5, 3.5, hd2, gHd2),
    block("f1-b4", "u-hd2", 5.5, 4.5, 5, 3.5, hd2, gHd2),
    block("f1-b5", "u-ev1", 0.5, 8.5, 10, 4, ev, "grp-ev"),
    block("f1-pb1", "u-pb1", 11.5, 8.5, 1.5, 1.5, u("PB-01", "Phone 1", "PHONE_BOOTH", "SUPPORT", 1), null),
    block("f1-pb2", "u-pb2", 13.5, 8.5, 1.5, 1.5, u("PB-02", "Phone 2", "PHONE_BOOTH", "SUPPORT", 1), null),
    block("f1-pb3", "u-pb3", 15.5, 8.5, 1.5, 1.5, u("PB-03", "Phone 3", "PHONE_BOOTH", "SUPPORT", 1), null),
    block("f1-rec", null, 11.5, 0.5, 5.5, 3, reception, "grp-rec"),
  ];

  const layout: LayoutJSON = {
    canvas: canvas(18, 13),
    blocks,
  };

  const avail: UnitAvailability[] = [
    availability("u-hd1", "available", 180, buildDaySlots(), 1),
    availability("u-hd2", "limited", 220, buildDaySlots(["11:00", "14:00"]), 2),
    availability("u-ev1", "available", 1200, buildDaySlots(), 3, { need_approval: true }),
    availability("u-pb1", "available", 150, buildDaySlots(), 4),
    availability("u-pb2", "booked", 150, buildDaySlots(HOURS_ALL), 5),
    availability("u-pb3", "available", 175, buildDaySlots(), 6),
  ];

  return {
    id: "f1",
    floorTitle: "Siam Square Hub — Floor 1",
    floorSubtitle: "Building A · Ground floor · Select a space to view details and book",
    layout,
    availability: avail,
  };
}

/** Floor 2 — dedicated, meeting, phone, private office */
export function buildFloor2(): DemoFloor {
  const u = unitData;
  const blocks: BlockData[] = [];
  let bi = 0;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 2; c++) {
      const id = `u-dd-${r}-${c}`;
      const ud = u(`DD-${r}${c}`, `Dedicated ${r + 1}${c + 1}`, "DEDICATED_DESK", "WORK", 1);
      blocks.push(block(`f2-b${bi++}`, id, 0.5 + c * 3.5, 0.5 + r * 2.5, 3, 2, ud, null));
    }
  }
  blocks.push(
    block(
      "f2-mr1",
      "u-mr1",
      8,
      0.5,
      3,
      2.5,
      u("MR-2A", "Meeting A", "MEETING_ROOM", "MEETING", 8),
      null,
    ),
  );
  blocks.push(
    block(
      "f2-mr2",
      "u-mr2",
      11.5,
      0.5,
      3,
      2.5,
      u("MR-2B", "Meeting B", "MEETING_ROOM", "MEETING", 6),
      null,
    ),
  );
  blocks.push(
    block("f2-pb1", "u-pb1", 8, 3.5, 1.5, 1.5, u("PB-21", "Phone 21", "PHONE_BOOTH", "SUPPORT", 1), null),
  );
  blocks.push(
    block("f2-pb2", "u-pb2", 10, 3.5, 1.5, 1.5, u("PB-22", "Phone 22", "PHONE_BOOTH", "SUPPORT", 1), null),
  );
  blocks.push(
    block(
      "f2-po1",
      "u-po1",
      12,
      3.5,
      4,
      3,
      u("PO-01", "Suite 01", "PRIVATE_OFFICE", "WORK", 6),
      null,
    ),
  );

  const layout: LayoutJSON = { canvas: canvas(17, 7), blocks };

  const avail: UnitAvailability[] = [
    ...[0, 1, 2, 3].map((k) => {
      const r = Math.floor(k / 2);
      const c = k % 2;
      return availability(`u-dd-${r}-${c}`, "available", 450 + k * 20, buildDaySlots(), 10 + k);
    }),
    availability("u-mr1", "available", 850, buildDaySlots(), 20),
    availability("u-mr2", "limited", 720, buildDaySlots(["10:00", "15:00"]), 21),
    availability("u-pb1", "available", 160, buildDaySlots(), 22),
    availability("u-pb2", "maintenance", 160, buildDaySlots(HOURS_ALL), 23),
    availability("u-po1", "available", 2400, buildDaySlots(), 24),
  ];

  return {
    id: "f2",
    floorTitle: "Siam Square Hub — Floor 2",
    floorSubtitle: "Building A · Select a space to view details and book",
    layout,
    availability: avail,
  };
}

/** Floor 3 — mixed */
export function buildFloor3(): DemoFloor {
  const u = unitData;
  const blocks: BlockData[] = [];

  for (let i = 0; i < 3; i++) {
    blocks.push(
      block(
        `f3-hd${i}`,
        `u-hd${i}`,
        0.5 + i * 4,
        0.5,
        3.5,
        2.5,
        u(`HD-3${i}`, `Hot zone ${i + 1}`, "HOT_DESK", "WORK", 12 + i * 2),
        null,
      ),
    );
  }
  const gMr = "g-mr-com";
  const mrUd = u("MR-3A", "Meeting Alpha", "MEETING_ROOM", "MEETING", 8);
  blocks.push(block("f3-mr-a", "u-mr1", 0.5, 3.5, 2.5, 2.5, mrUd, gMr));
  blocks.push(block("f3-mr-b", "u-mr1", 3, 3.5, 2.5, 2.5, mrUd, gMr));
  blocks.push(
    block(
      "f3-mr2",
      "u-mr2",
      6,
      3.5,
      3,
      2.5,
      u("MR-3B", "Meeting Beta", "MEETING_ROOM", "MEETING", 10),
      null,
    ),
  );
  blocks.push(
    block(
      "f3-mr3",
      "u-mr3",
      9.5,
      3.5,
      3,
      2.5,
      u("MR-3C", "Meeting Gamma", "MEETING_ROOM", "MEETING", 8),
      null,
    ),
  );
  blocks.push(
    block(
      "f3-po1",
      "u-po1",
      0.5,
      6.5,
      4,
      3,
      u("PO-31", "Office 31", "PRIVATE_OFFICE", "WORK", 4),
      null,
    ),
  );
  blocks.push(
    block(
      "f3-po2",
      "u-po2",
      5,
      6.5,
      4,
      3,
      u("PO-32", "Office 32", "PRIVATE_OFFICE", "WORK", 6),
      null,
    ),
  );
  blocks.push(
    block(
      "f3-ev",
      "u-ev1",
      9.5,
      6.5,
      5,
      3,
      u("EV-3", "Event Hall", "EVENT_SPACE", "EVENT", 100),
      null,
    ),
  );
  for (let i = 0; i < 3; i++) {
    blocks.push(
      block(
        `f3-pb${i}`,
        `u-pb${i}`,
        0.5 + i * 2,
        10,
        1.5,
        1.5,
        u(`PB-3${i}`, `Booth ${i + 1}`, "PHONE_BOOTH", "SUPPORT", 1),
        null,
      ),
    );
  }
  blocks.push(
    block(
      "f3-dd1",
      "u-dd1",
      6,
      10,
      3,
      2.5,
      u("DD-31", "Desk pod", "DEDICATED_DESK", "WORK", 1),
      null,
    ),
  );
  blocks.push(
    block(
      "f3-dd2",
      "u-dd2",
      9.5,
      10,
      3,
      2.5,
      u("DD-32", "Desk pod", "DEDICATED_DESK", "WORK", 1),
      null,
    ),
  );

  const layout: LayoutJSON = { canvas: canvas(15, 12), blocks };

  const avail: UnitAvailability[] = [
    availability("u-hd0", "available", 200, buildDaySlots(), 30),
    availability("u-hd1", "available", 210, buildDaySlots(), 31),
    availability("u-hd2", "limited", 195, buildDaySlots(["12:00"]), 32),
    availability("u-mr1", "available", 900, buildDaySlots(), 33),
    availability("u-mr2", "limited", 880, buildDaySlots(["09:00", "10:00", "11:00"]), 34),
    availability("u-mr3", "booked", 850, buildDaySlots(HOURS_ALL), 35),
    availability("u-po1", "available", 2600, buildDaySlots(), 36),
    availability("u-po2", "available", 3200, buildDaySlots(), 37),
    availability("u-ev1", "available", 1500, buildDaySlots(), 38, { need_approval: true }),
    availability("u-pb0", "available", 165, buildDaySlots(), 39),
    availability("u-pb1", "booked", 150, buildDaySlots(HOURS_ALL), 40),
    availability("u-pb2", "available", 175, buildDaySlots(), 41),
    availability("u-dd1", "available", 480, buildDaySlots(), 42),
    availability("u-dd2", "available", 500, buildDaySlots(), 43),
  ];

  return {
    id: "f3",
    floorTitle: "Siam Square Hub — Floor 3",
    floorSubtitle: "Building A · Select a space to view details and book",
    layout,
    availability: avail,
  };
}

export function buildAllDemoFloors(): DemoFloor[] {
  return [buildFloor1(), buildFloor2(), buildFloor3()];
}
