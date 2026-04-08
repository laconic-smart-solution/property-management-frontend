# Prompt: Admin — Booking & Reservation Module

## Context

This is the **Booking & Reservation** module for the admin side of the AI-Enabled Smart SaaS Property Management Platform. It is a micro frontend module that mounts inside the admin host layout at `/bookings/*`.

This module handles reservation management, rate configuration, blackout date management, guest tracking, and facility reservations.

**No API binding yet** — use dummy data. Use the same admin host layout, shared components, and design system established in the Property Management module.

---

## Design system reference

```
Primary (Gold):     #E7AE59 (main), #D49A42 (hover), #B07D2E (deep), #FDF6EB (subtle bg), #8B6520 (text on gold bg)
Neutral (Stone):    #1C1917 (dark), #292524 (card dark), #FAFAF9 (page bg), #78716C (secondary text), #E7E5E4 (border)
Success (Teal):     #0D9488 (main), #115E59 (text), #F0FDFA (bg)
Warning (Orange):   #F97316 (main), #9A3412 (text), #FFF7ED (bg)
Error (Red):        #DC2626 (main), #991B1B (text), #FEF2F2 (bg)
Info (Indigo):      #6366F1 (main), #3730A3 (text), #EEF2FF (bg)
```

---

## Data models (from ERD)

```typescript
// --- Enums ---

enum ReservationStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  CHECKED_IN = "CHECKED_IN",
  CHECKED_OUT = "CHECKED_OUT",
  CANCELLED = "CANCELLED",
  NO_SHOW = "NO_SHOW",
}

enum ReservationSource {
  DIRECT = "DIRECT",
  ONLINE = "ONLINE",
  AGENT = "AGENT",
}

enum RateType {
  DAILY = "DAILY",
  WEEKLY = "WEEKLY",
  MONTHLY = "MONTHLY",
}

enum RateStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
}

enum GuestIdType {
  PASSPORT = "PASSPORT",
  NATIONAL_ID = "NATIONAL_ID",
}

enum FacilityReservationStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  CANCELLED = "CANCELLED",
}

// --- Interfaces ---

interface Reservation {
  id: string;
  unit_id: string;
  customer_id: string;
  reservation_code: string;
  check_in_date: string;       // ISO date
  check_out_date: string;      // ISO date
  guest_count: number;
  total_amount: number;
  special_requests: string;
  source: ReservationSource;
  created_at: string;          // ISO datetime
  status: ReservationStatus;
}

interface Rate {
  id: string;
  unit_id: string;
  rate_name: string;
  rate_type: RateType;
  amount: number;
  effective_from: string;      // ISO date
  effective_to: string;        // ISO date
  status: RateStatus;
}

interface Blackout {
  id: string;
  unit_id: string;
  start_date: string;          // ISO date
  end_date: string;            // ISO date
  reason: string;
  created_by: string;
}

interface Guest {
  id: string;
  reservation_id: string;
  first_name: string;
  last_name: string;
  id_type: GuestIdType;
  id_number: string;
  is_primary: boolean;
}

interface FacilityReservation {
  id: string;
  facility_id: string;
  reserved_by: string;         // customer_id or user reference
  reservation_date: string;    // ISO date
  start_time: string;          // "HH:mm"
  end_time: string;            // "HH:mm"
  purpose: string;
  status: FacilityReservationStatus;
}
```

---

## Status badge color mapping

```typescript
// Reservation statuses
const RESERVATION_STATUS_COLORS = {
  PENDING:     { bg: "#FFF7ED", text: "#9A3412", dot: "#F97316" },
  CONFIRMED:   { bg: "#EEF2FF", text: "#3730A3", dot: "#6366F1" },
  CHECKED_IN:  { bg: "#F0FDFA", text: "#115E59", dot: "#0D9488" },
  CHECKED_OUT: { bg: "#F5F5F4", text: "#44403C", dot: "#78716C" },
  CANCELLED:   { bg: "#FEF2F2", text: "#991B1B", dot: "#DC2626" },
  NO_SHOW:     { bg: "#FEF2F2", text: "#991B1B", dot: "#DC2626" },
};

// Rate statuses
const RATE_STATUS_COLORS = {
  ACTIVE:   { bg: "#F0FDFA", text: "#115E59" },
  INACTIVE: { bg: "#F5F5F4", text: "#44403C" },
};

// Facility reservation statuses
const FACILITY_STATUS_COLORS = {
  PENDING:   { bg: "#FFF7ED", text: "#9A3412" },
  APPROVED:  { bg: "#F0FDFA", text: "#115E59" },
  REJECTED:  { bg: "#FEF2F2", text: "#991B1B" },
  CANCELLED: { bg: "#F5F5F4", text: "#44403C" },
};

// Source badges
const SOURCE_COLORS = {
  DIRECT: { bg: "#FDF6EB", text: "#8B6520" },
  ONLINE: { bg: "#EEF2FF", text: "#3730A3" },
  AGENT:  { bg: "#F5F3FF", text: "#5B21B6" },
};
```

---

## Screens & routes

### Screen 1 — Reservation list (`/bookings`)

**Purpose:** Overview of all reservations the admin manages. This is the landing page for the module.

**Page header:**

- Breadcrumb: `Bookings`
- Title: "Bookings & Reservations"
- Primary button: "+ New Reservation" (opens create modal)
- Secondary button: "Calendar View" toggle (switches between table and calendar)

**Summary cards (top row, 4 cards):**

| Card           | Value                                      | Color     |
| -------------- | ------------------------------------------ | --------- |
| Total bookings | Count of all reservations (this month)     | Default   |
| Pending        | Count where status = PENDING               | Orange    |
| Checked in     | Count where status = CHECKED_IN (today)    | Teal      |
| Revenue        | Sum of total_amount (this month)           | Gold      |

**Tabs below cards:**

| Tab         | Content                                              |
| ----------- | ---------------------------------------------------- |
| All         | All reservations                                     |
| Upcoming    | PENDING + CONFIRMED, check_in_date >= today          |
| In-house    | CHECKED_IN                                           |
| Completed   | CHECKED_OUT                                          |
| Cancelled   | CANCELLED + NO_SHOW                                  |

**Filter bar:**

- Search input: searches by reservation code, customer name, unit name
- Date range picker: filter by check-in date range
- Status dropdown: All / Pending / Confirmed / Checked In / Checked Out / Cancelled / No Show
- Source dropdown: All / Direct / Online / Agent
- Project dropdown: filter by project (from property module data)

**Table view — columns:**

| Column           | Content                                                     |
| ---------------- | ----------------------------------------------------------- |
| Reservation code | Code (clickable → navigates to reservation detail)          |
| Guest            | Primary guest name (from BOOK_GUEST linked data)            |
| Unit             | Unit name + code                                            |
| Check-in         | check_in_date (formatted)                                   |
| Check-out        | check_out_date (formatted)                                  |
| Guests           | guest_count number                                          |
| Amount           | total_amount (formatted as currency ฿)                      |
| Source           | Badge (Direct / Online / Agent)                             |
| Status           | Badge (color-coded per status)                              |
| Actions          | 3-dot menu → View, Edit, Check In, Cancel                   |

**Table row behavior:**

- Clickable rows → navigate to reservation detail
- Hover highlight
- Rows are sortable by any column
- Pagination: 10 / 25 / 50 per page

**Calendar view:**

An alternate view toggled by the "Calendar View" button. Shows reservations on a weekly or monthly calendar grid.

- Each day cell shows reservation cards stacked vertically
- Each card shows: reservation code, guest name, unit name, status dot
- Cards are colored by status
- Click a card → navigate to reservation detail
- Click an empty cell → open "New Reservation" modal with that date pre-filled
- Week/Month toggle at the top of the calendar
- Today is highlighted with a gold left border or background tint

---

### Screen 2 — Reservation detail (`/bookings/:reservationId`)

**Purpose:** Full detail view of a single reservation with guest info and actions.

**Page header:**

- Breadcrumb: `Bookings > [Reservation Code]`
- Title: Reservation code as title (e.g., "BK-2026-0042")
- Status badge (large, next to title)
- Action buttons (context-dependent — see below)

**Action buttons by status:**

| Current status | Available actions                                      |
| -------------- | ------------------------------------------------------ |
| PENDING        | "Confirm" (primary), "Cancel" (danger outline)         |
| CONFIRMED      | "Check In" (primary), "Modify" (outline), "Cancel"     |
| CHECKED_IN     | "Check Out" (primary)                                  |
| CHECKED_OUT    | No actions (read-only)                                 |
| CANCELLED      | No actions (read-only)                                 |
| NO_SHOW        | No actions (read-only)                                 |

**Content — tabbed layout:**

##### Tab: Overview

**Reservation info card:**

```
┌─────────────────────────────────────────────────────┐
│  Reservation details                                 │
│                                                      │
│  Code        BK-2026-0042                           │
│  Status      [Confirmed]                            │
│  Source      [Online]                                │
│  Created     2 Apr 2026, 10:30 AM                   │
│                                                      │
│  ── Schedule ──────────────────────────────────────  │
│  Check-in    Tue, 8 Apr 2026                        │
│  Check-out   Thu, 10 Apr 2026                       │
│  Duration    2 nights                                │
│                                                      │
│  ── Space ─────────────────────────────────────────  │
│  Unit        Meeting Room Alpha (3B-01)             │
│  Location    Siam Square Hub · Building A · Floor 3 │
│                                                      │
│  ── Pricing ───────────────────────────────────────  │
│  Rate        Daily Rate · ฿ 2,500/day              │
│  Guests      3                                      │
│  Subtotal    ฿ 5,000                                │
│  Total       ฿ 5,000                                │
│                                                      │
│  ── Special requests ──────────────────────────────  │
│  "Need extra chairs and a projector setup"          │
│                                                      │
└─────────────────────────────────────────────────────┘
```

Use a card layout with labeled sections separated by subtle dividers. Labels on the left (secondary text), values on the right (primary text).

**Stay summary card (side or below on mobile):**

```
┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐
│ 2 nights  │  │ 3 guests  │  │ ฿ 5,000   │  │ Online    │
│ Duration  │  │ Guests    │  │ Total     │  │ Source    │
└───────────┘  └───────────┘  └───────────┘  └───────────┘
```

Four stat cards in a row at the top of the overview.

##### Tab: Guests

Table of guests linked to this reservation (from BOOK_GUEST):

| Column       | Content                                |
| ------------ | -------------------------------------- |
| Name         | first_name + last_name                 |
| ID type      | Badge (Passport / National ID)         |
| ID number    | id_number (partially masked: ****1234) |
| Primary      | Check icon if is_primary = true        |
| Actions      | Edit, Remove                           |

- "Add Guest" button above table
- Primary guest is highlighted with a subtle gold left border on the row

##### Tab: Activity log

A timeline of status changes and actions taken on this reservation:

```
● Confirmed — 3 Apr 2026, 2:00 PM
│  Admin: John D. confirmed the reservation.
│
● Created — 2 Apr 2026, 10:30 AM
   Reservation created via Online booking.
```

Each entry: status dot (color-coded), action description, timestamp, who performed it.

---

### Screen 3 — Create / edit reservation (modal)

**Trigger:** "New Reservation" button on the list page, or "Modify" on reservation detail.

**Modal form — multi-step:**

**Step 1 — Select space**

- Project dropdown (from property data)
- Building dropdown (filtered by project)
- Floor dropdown (filtered by building)
- Unit dropdown (filtered by floor, shows only available units)
- Selected unit shows a mini preview card: unit name, type badge, capacity, area

**Step 2 — Schedule & rate**

- Check-in date (date picker)
- Check-out date (date picker)
- Duration auto-calculates and displays: "2 nights" or "3 hours"
- Rate dropdown: shows rates defined for this unit (from BOOK_RATE), filtered by `effective_from/to` covering the booking dates and `status = ACTIVE`
- Selected rate shows: rate name, type (Daily/Weekly/Monthly), amount
- Total amount auto-calculates: rate × duration
- If the selected dates overlap with a blackout period (from BOOK_BLACKOUT), show a warning inline: "This unit has a blackout from [date] to [date]: [reason]"

**Step 3 — Guest info**

- Guest count (number input)
- Primary guest: first name, last name, ID type (dropdown: Passport / National ID), ID number
- "Add another guest" button → adds additional guest form rows
- Each additional guest: first name, last name, ID type, ID number, remove button
- Special requests (textarea, optional)

**Step 4 — Review & confirm**

- Summary of all inputs: unit, dates, rate, guests, total
- Source dropdown: Direct / Online / Agent (admin selects how the booking was received)
- "Create Reservation" button (primary, gold)
- On create: generate reservation code (e.g., BK-2026-XXXX), set status to CONFIRMED

**For edit mode:** pre-fill all fields with existing data. Show "Save Changes" instead of "Create". Only editable fields change — reservation code and created_at stay read-only.

---

### Screen 4 — Rate management (`/bookings/rates`)

**Purpose:** Admin configures pricing rates for units.

**Page header:**

- Breadcrumb: `Bookings > Rates`
- Title: "Rate Management"
- Primary button: "+ Add Rate"

**Filter bar:**

- Search: by rate name or unit name
- Rate type dropdown: All / Daily / Weekly / Monthly
- Status dropdown: All / Active / Inactive
- Project/Building dropdown: filter by property hierarchy

**Table columns:**

| Column          | Content                                         |
| --------------- | ----------------------------------------------- |
| Rate name       | Name (clickable → opens edit modal)             |
| Unit            | Unit name + code                                |
| Type            | Badge (Daily / Weekly / Monthly)                |
| Amount          | Formatted currency (฿)                          |
| Effective from  | Date                                            |
| Effective to    | Date                                            |
| Status          | Badge (Active / Inactive)                       |
| Actions         | Edit, Deactivate/Activate, Delete               |

**Rate type badge colors:**

```typescript
const RATE_TYPE_COLORS = {
  DAILY:   { bg: "#EEF2FF", text: "#3730A3" },
  WEEKLY:  { bg: "#F5F3FF", text: "#5B21B6" },
  MONTHLY: { bg: "#FDF6EB", text: "#8B6520" },
};
```

**Add/Edit rate modal:**

Fields:
- Unit (dropdown — searchable, shows unit code + name + project)
- Rate name (text input, e.g., "Standard Daily", "Weekend Rate", "Monthly Premium")
- Rate type (dropdown: Daily / Weekly / Monthly)
- Amount (number input with currency prefix ฿)
- Effective from (date picker)
- Effective to (date picker)
- Status (toggle: Active / Inactive)

Validation:
- Amount must be > 0
- Effective from must be before effective to
- Warn if date range overlaps with another active rate of the same type for the same unit

---

### Screen 5 — Blackout management (`/bookings/blackouts`)

**Purpose:** Admin blocks out dates where specific units are unavailable (maintenance, holidays, private events, etc.).

**Page header:**

- Breadcrumb: `Bookings > Blackouts`
- Title: "Blackout Dates"
- Primary button: "+ Add Blackout"

**View options:** Table view (default) and Calendar view toggle.

**Table columns:**

| Column       | Content                                    |
| ------------ | ------------------------------------------ |
| Unit         | Unit name + code                           |
| Start date   | start_date                                 |
| End date     | end_date                                   |
| Duration     | Calculated days                            |
| Reason       | Reason text (truncated)                    |
| Created by   | Admin name who created it                  |
| Actions      | Edit, Delete                               |

**Calendar view:**

- Monthly calendar grid
- Blackout periods shown as horizontal bars spanning the date range
- Each bar shows unit name and is colored by unit type
- Hover on a bar shows tooltip: unit name, reason, dates
- Click on a bar → edit modal
- Click on an empty date → add blackout modal with date pre-filled

**Add/Edit blackout modal:**

Fields:
- Unit (dropdown — searchable)
- Start date (date picker)
- End date (date picker)
- Reason (text input, e.g., "Building maintenance", "Private event", "Holiday closure")

Validation:
- Start date must be before end date
- Warn if the blackout period overlaps with existing confirmed reservations for this unit. Show: "Warning: 2 confirmed reservations exist during this period. Creating this blackout will not auto-cancel them."

---

### Screen 6 — Facility reservations (`/bookings/facilities`)

**Purpose:** Manage reservations for shared facilities (gym, parking, pool, meeting rooms defined as facilities — separate from unit bookings).

**Page header:**

- Breadcrumb: `Bookings > Facilities`
- Title: "Facility Reservations"
- Primary button: "+ New Facility Booking"

**Filter bar:**

- Search: by facility name or reserved by name
- Status dropdown: All / Pending / Approved / Rejected / Cancelled
- Date picker: filter by reservation date
- Facility type dropdown: All / Gym / Parking / Pool / Meeting Room

**Table columns:**

| Column            | Content                                      |
| ----------------- | -------------------------------------------- |
| Facility          | Facility name                                |
| Reserved by       | Customer/tenant name                         |
| Date              | reservation_date                             |
| Time              | start_time — end_time                        |
| Duration          | Calculated hours                             |
| Purpose           | Purpose text (truncated)                     |
| Status            | Badge (Pending / Approved / Rejected / Cancelled) |
| Actions           | Approve, Reject, Cancel (context-dependent)  |

**Action buttons by status:**

| Current status | Available actions                              |
| -------------- | ---------------------------------------------- |
| PENDING        | "Approve" (teal), "Reject" (red outline)       |
| APPROVED       | "Cancel" (outline)                             |
| REJECTED       | No actions                                     |
| CANCELLED      | No actions                                     |

**Approve/Reject** should work inline — click the action button in the table row, show a small confirmation popover or toast, update status immediately without navigating away.

**Add/Edit facility reservation modal:**

Fields:
- Facility (dropdown — from PRTY_FACILITY data)
- Reserved by (customer dropdown — searchable)
- Date (date picker)
- Start time (time picker)
- End time (time picker)
- Purpose (text input)

Validation:
- End time must be after start time
- Check for conflicts: warn if another approved reservation exists for the same facility at overlapping times

---

## Sidebar navigation

Within the Bookings module, add a **sub-navigation** — either as tabs at the top of the content area or as nested items under "Bookings" in the host sidebar.

| Label               | Route              | Description                    |
| -------------------- | ------------------ | ------------------------------ |
| Reservations         | /bookings          | Main reservation list          |
| Rates                | /bookings/rates    | Rate configuration             |
| Blackout dates       | /bookings/blackouts| Blackout period management     |
| Facility bookings    | /bookings/facilities| Facility reservation mgmt     |

**Recommended approach:** Use horizontal tabs at the top of the module content area, below the page header. This keeps the host sidebar clean while providing easy access to sub-sections.

```
┌──────────────────────────────────────────────────────────────┐
│  Bookings & Reservations                    [+ New Booking]  │
├──────────────────────────────────────────────────────────────┤
│  [Reservations]  [Rates]  [Blackout dates]  [Facilities]    │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  (active tab content renders here)                           │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

Active tab: gold underline border (#E7AE59, 2px bottom). Text: stone-900. Inactive: stone-500, no border.

---

## Quick actions on reservation list

For common admin workflows, provide **quick action buttons** that work without navigating away from the list:

**Check In:** For CONFIRMED reservations where check_in_date = today. Show a small "Check In" button directly in the table row. On click: update status to CHECKED_IN, show success toast.

**Check Out:** For CHECKED_IN reservations. Show "Check Out" button in the row. On click: update to CHECKED_OUT, show toast.

**These inline actions save admins from clicking into detail pages for routine status changes.**

---

## Create / edit forms — shared patterns

All modals in this module should follow the same pattern:

- **Modal width:** 480px for simple forms, 640px for multi-step forms
- **Header:** Title + close button (X icon)
- **Body:** Form fields with consistent spacing (gap-3 between fields)
- **Labels:** 12px, secondary text, above input
- **Inputs:** Full width, standard height (36px)
- **Dropdowns:** Searchable where the list could be long (units, customers)
- **Footer:** "Cancel" (outline) + "Save" / "Create" (gold primary), right-aligned
- **Validation:** Inline error messages below fields in red, shown on blur or submit
- **Loading:** Button shows spinner on save, disabled until complete

---

## Dummy data requirements

Create realistic dummy data for:

**Reservations (at least 25):**

- Mix of all 6 statuses
- Spread across the next 30 days and past 30 days
- Mix of sources (Direct, Online, Agent)
- Various units across different projects/buildings
- Amounts ranging from ฿500 to ฿50,000
- Some with special requests, some without
- Reservation codes follow pattern: BK-YYYY-NNNN

**Rates (at least 15):**

- Multiple rates per unit (standard, weekend, premium)
- Mix of daily, weekly, monthly types
- Amounts ranging from ฿150/day to ฿25,000/month
- Some active, some inactive
- Various effective date ranges (some current, some expired, some future)

**Blackouts (at least 5):**

- Mix of reasons: "Building maintenance", "Holiday closure", "Private event", "Renovation", "Staff training"
- Various date ranges (1 day to 2 weeks)
- Different units

**Guests (2-3 per reservation):**

- Mix of passport and national ID types
- One primary guest per reservation
- Realistic Thai and international names

**Facility reservations (at least 10):**

- Mix of all 4 statuses
- Various facilities (gym, parking, pool, meeting room)
- Different time slots throughout the day
- Various purposes: "Team meeting", "Client presentation", "Birthday party", "Yoga session", "Car parking"

---

## UI component patterns (consistent with Property Management module)

**Page header:** Breadcrumb + page title + action buttons. Same layout and spacing as Property Management.

**Data tables:** Sortable columns, row hover, pagination (10/25/50), consistent column alignment.

**Status badges:** Pill-shaped, same component as Property Management module — `rounded-full, px-2.5, py-0.5, text-xs, font-medium`.

**Stat cards:** White background, subtle border, icon + label (muted) + value (large). 4-column grid on desktop, 2 on mobile.

**Modals:** Overlay with backdrop, header with title + close, body with fields, footer with cancel + save.

**Empty states:** Icon + message + CTA button. Same pattern as other modules.

**Filter bar:** Search left, dropdowns center, view toggle right. Active filters as removable chips.

**Calendar components:** Use a clean calendar grid with consistent styling. Today highlighted, selected dates in gold, past dates dimmed.

---

## Screens summary

| # | Screen                 | Route                    | Purpose                           |
| - | ---------------------- | ------------------------ | --------------------------------- |
| 1 | Reservation list       | /bookings                | All reservations (table + calendar) |
| 2 | Reservation detail     | /bookings/:id            | Full booking detail + guests + log |
| 3 | Create reservation     | /bookings (modal)        | Multi-step booking creation       |
| 4 | Edit reservation       | /bookings/:id (modal)    | Modify existing booking           |
| 5 | Rate list              | /bookings/rates          | Rate configuration table          |
| 6 | Add/edit rate          | /bookings/rates (modal)  | Rate form                         |
| 7 | Blackout list          | /bookings/blackouts      | Blackout management (table + cal) |
| 8 | Add/edit blackout      | /bookings/blackouts (modal) | Blackout form                  |
| 9 | Facility reservations  | /bookings/facilities     | Facility booking management       |
| 10| Add/edit facility booking | /bookings/facilities (modal) | Facility reservation form   |
