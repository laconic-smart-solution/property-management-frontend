# Prompt: Admin Host Layout + Property Management Module (Micro Frontend)

## Project Context

We are building an **AI-Enabled Smart SaaS Property Management Platform** for managing co-working / flexible workspace properties. The architecture is **micro frontend** — one host app provides the admin shell (layout, navigation, auth frame), and each module is a self-contained micro frontend that mounts inside it.

This prompt covers **two deliverables**:

1. **Host App** — The admin layout shell
2. **Property Management Module** — The first micro frontend module

**Tech notes:**

- Frontend only — no API binding yet, use dummy/mock data
- Clean, professional SaaS admin UI
- Use TypeScript + React
- Use Tailwind CSS for styling
- Use Lucide React for icons
- All data models follow the ERD schema defined below

---

## Part 1 — Host App (Admin Layout Shell)

### Layout Structure

```
┌─────────────────────────────────────────────────┐
│  Top Bar                                        │
├──────────┬──────────────────────────────────────┤
│          │                                      │
│  Side    │   Main Content Area                  │
│  bar     │   (Module renders here)              │
│          │                                      │
│          │                                      │
│          │                                      │
│          │                                      │
├──────────┴──────────────────────────────────────┤
```

### Top Bar

- Left: App logo + app name ("PropManager" or similar)
- Center: Global search input (placeholder only — not functional yet)
- Right:
  - Notification bell icon with badge count
  - User avatar + name dropdown (static, shows: Profile, Settings, Logout)

### Sidebar Navigation

Collapsible sidebar (expanded/collapsed state toggle). Each item has an icon + label. Group items logically.

**Menu Items:**

| Label                        | Icon suggestion | Route path      |
| ---------------------------- | --------------- | --------------- |
| Dashboard                    | LayoutDashboard | /               |
| Property Management          | Building2       | /properties     |
| Booking & Reservation        | CalendarCheck   | /bookings       |
| Tenant & Customer            | Users           | /tenants        |
| Billing & Payment            | CreditCard      | /billing        |
| Maintenance & Service        | Wrench          | /maintenance    |
| Communication & Notification | MessageSquare   | /communications |
| Analytics & Reporting        | BarChart3       | /analytics      |
| ─── divider ───              |                 |                 |
| User & Access Control        | Shield          | /users          |
| Integration & API            | Plug            | /integrations   |
| Document Management          | FileText        | /documents      |

**Sidebar behavior:**

- Expanded: icon + label visible
- Collapsed: icon only, label appears as tooltip on hover
- Active route is highlighted with accent color + left border indicator
- Hover state on menu items
- Collapse toggle button at the bottom of sidebar

### Main Content Area

- Renders the active module/route content
- Has consistent padding
- Includes a **breadcrumb bar** at the top of the content area (e.g., `Properties > Siam Square Project > Building A`)

### Global UI Requirements

- Light theme as default
- Consistent color system via CSS variables / Tailwind config:
  - Primary: Blue (#2563EB or similar)
  - Sidebar background: Dark (slate-900 or neutral-900)
  - Sidebar text: neutral-300 / white
  - Content background: neutral-50 or gray-50
  - Card background: white
  - Status colors: green (active/available), amber (maintenance/pending), red (closed/disabled), gray (inactive)
- Font: Use a clean sans-serif — "DM Sans", "Plus Jakarta Sans", or "Outfit"
- Border radius: 8px for cards, 6px for inputs/buttons
- Shadow: subtle (shadow-sm) for cards
- Transitions: smooth 200ms for sidebar collapse, hover states

---

## Part 2 — Property Management Module

This module mounts inside the host's main content area at `/properties/*`.

### Data Models (from ERD)

Use these TypeScript interfaces. Populate with realistic dummy data.

```typescript
// --- Enums ---

enum ProjectStatus {
  ACTIVE = "ACTIVE",
  MAINTENANCE = "MAINTENANCE",
  CLOSED = "CLOSED",
}

enum BuildingStatus {
  ACTIVE = "ACTIVE",
  CLOSED = "CLOSED",
}

enum FloorStatus {
  ACTIVE = "ACTIVE",
  RESTRICTED = "RESTRICTED",
  CLOSED = "CLOSED",
}

enum UnitType {
  HOT_DESK = "HOT_DESK",
  DEDICATED_DESK = "DEDICATED_DESK",
  MEETING_ROOM = "MEETING_ROOM",
  PRIVATE_OFFICE = "PRIVATE_OFFICE",
  EVENT_SPACE = "EVENT_SPACE",
  PHONE_BOOTH = "PHONE_BOOTH",
}

enum UnitCategory {
  WORK = "WORK",
  MEETING = "MEETING",
  EVENT = "EVENT",
  SUPPORT = "SUPPORT",
}

enum UnitStatus {
  AVAILABLE = "AVAILABLE",
  MAINTENANCE = "MAINTENANCE",
  DISABLED = "DISABLED",
}

enum FacilityType {
  GYM = "GYM",
  PARKING = "PARKING",
  POOL = "POOL",
  MEETING_ROOM = "MEETING_ROOM",
}

// --- Interfaces ---

interface Country {
  id: string;
  name: string;
}

interface City {
  id: string;
  country_id: string;
  name: string;
}

interface Project {
  id: string;
  city_id: string;
  name: string;
  timezone: string;
  status: ProjectStatus;
}

interface Building {
  id: string;
  project_id: string;
  code: string;
  name: string;
  address_line_1: string;
  address_line_2?: string;
  total_floors: number;
  total_area_sqm: number;
  status: BuildingStatus;
}

interface Floor {
  id: string;
  building_id: string;
  floor_number: number;
  display_name: string;
  total_area_sqm: number;
  max_occupancy: number;
  status: FloorStatus;
}

interface Unit {
  id: string;
  floor_id: string;
  code: string;
  name: string;
  type: UnitType;
  category: UnitCategory;
  capacity: number;
  total_area_sqm: number;
  is_reservable: boolean;
  is_bookable: boolean;
  need_approval: boolean;
  status: UnitStatus;
}

interface Facility {
  id: string;
  project_id: string;
  name: string;
  type: FacilityType;
}
```

### Dummy Data Requirements

Create at least:

- 2 countries (e.g., Thailand, Singapore)
- 3 cities (e.g., Bangkok, Chiang Mai, Singapore)
- 3 projects across those cities
- 2–3 buildings per project
- 3–5 floors per building
- 5–10 units per floor (mix of all unit types)
- 2–4 facilities per project

Store all dummy data in a `/mock` or `/data` folder as separate files (e.g., `projects.ts`, `buildings.ts`, etc.) for easy replacement with real API later.

---

### Screens & Routes

#### Screen 1 — Project List (`/properties`)

**Purpose:** Overview of all projects (properties) the admin manages.

**Layout:**

- **Page header:** Title "Properties" + "Add Project" primary button (opens modal or navigates to create form)
- **Filter bar:** Search input, status filter dropdown (All / Active / Maintenance / Closed), city filter dropdown
- **View toggle:** Table view (default) | Card/Grid view

**Table view columns:**

| Column       | Content                                        |
| ------------ | ---------------------------------------------- |
| Project Name | Name (clickable → navigates to project detail) |
| City         | City name, Country name                        |
| Buildings    | Count of buildings                             |
| Total Units  | Count of units across all buildings            |
| Status       | Badge (color-coded)                            |
| Actions      | 3-dot menu → Edit, Archive                     |

**Card view:**

- Card per project showing: name, city, building count, unit count, status badge
- Grid layout: 3 columns on desktop, 2 on tablet, 1 on mobile

---

#### Screen 2 — Project Detail (`/properties/:projectId`)

**Purpose:** Deep view into a single project and its hierarchy.

**Page header:**

- Breadcrumb: `Properties > [Project Name]`
- Project name as page title
- Status badge next to title
- Action buttons: "Edit Project", "Add Building"

**Tab layout:**

##### Tab: Overview

- **Info card:** Project name, city, country, timezone, status
- **Stats row (4 cards):**
  - Total Buildings (count)
  - Total Floors (count)
  - Total Units (count)
  - Available Units (count where status = AVAILABLE)
- **Facilities list:** Simple table or tag-style chips showing project facilities

##### Tab: Buildings

- Table of buildings under this project

| Column     | Content                                         |
| ---------- | ----------------------------------------------- |
| Code       | Building code                                   |
| Building   | Name (clickable → navigates to building detail) |
| Address    | address_line_1                                  |
| Floors     | total_floors count                              |
| Area (sqm) | total_area_sqm                                  |
| Status     | Badge                                           |
| Actions    | Edit, View                                      |

##### Tab: Facilities

- Table of facilities

| Column  | Content       |
| ------- | ------------- |
| Name    | Facility name |
| Type    | Badge by type |
| Actions | Edit, Delete  |

- "Add Facility" button

---

#### Screen 3 — Building Detail (`/properties/:projectId/buildings/:buildingId`)

**Page header:**

- Breadcrumb: `Properties > [Project Name] > [Building Name]`
- Building name + code as title
- Status badge, "Edit Building" button

**Tab layout:**

##### Tab: Overview

- **Info card:** Code, name, address, total floors, total area, status
- **Stats row:**
  - Total Floors
  - Total Units
  - Available Units
  - Occupancy Rate % (Available / Total)

##### Tab: Floors

- Table of floors

| Column        | Content                                 |
| ------------- | --------------------------------------- |
| Floor         | display_name (clickable → floor detail) |
| Floor Number  | floor_number                            |
| Area (sqm)    | total_area_sqm                          |
| Max Occupancy | max_occupancy                           |
| Units         | Count of units on this floor            |
| Status        | Badge                                   |
| Actions       | Edit, View                              |

- "Add Floor" button

---

#### Screen 4 — Floor Detail (`/properties/:projectId/buildings/:buildingId/floors/:floorId`)

**Page header:**

- Breadcrumb: `Properties > [Project Name] > [Building Name] > [Floor Display Name]`
- Floor display name as title
- Status badge, "Edit Floor", "Add Unit" buttons

**Content:**

- **Info bar:** Floor number, total area, max occupancy, status
- **Unit summary chips:** Quick count by unit type (e.g., "Hot Desk: 12 | Meeting Room: 4 | Private Office: 6")

**Units Table:**

| Column     | Content                 |
| ---------- | ----------------------- |
| Code       | Unit code               |
| Name       | Unit name               |
| Type       | Badge (color per type)  |
| Category   | Badge                   |
| Capacity   | Number                  |
| Area (sqm) | total_area_sqm          |
| Reservable | Yes/No or check icon    |
| Bookable   | Yes/No or check icon    |
| Approval   | Required / Not required |
| Status     | Badge (color-coded)     |
| Actions    | Edit, Disable/Enable    |

**Filters above table:** Search, type dropdown, category dropdown, status dropdown

---

#### Screen 5 — Unit Detail (Side Panel / Drawer)

When clicking a unit row, open a **right-side drawer panel** (not a new page) to keep context.

**Drawer content:**

- Unit name + code as header
- Status badge
- **Details section:** Type, Category, Capacity, Area, Floor, Building, Project (as linked breadcrumb trail)
- **Flags section:** is_reservable, is_bookable, need_approval shown as toggle-style indicators (read-only for now)
- **Actions:** "Edit Unit" button, "Change Status" dropdown

---

### Create/Edit Forms

All create and edit forms should be **modal dialogs** or **drawer panels** — not separate pages. This keeps admin flow fast.

#### Add/Edit Project Modal

Fields: name, city (dropdown from cities), timezone (dropdown), status (dropdown)

#### Add/Edit Building Modal

Fields: code, name, address_line_1, address_line_2, total_floors (number), total_area_sqm (number), status (dropdown)

#### Add/Edit Floor Modal

Fields: floor_number (number), display_name, total_area_sqm (number), max_occupancy (number), status (dropdown)

#### Add/Edit Unit Modal

Fields: code, name, type (dropdown from UnitType), category (dropdown from UnitCategory), capacity (number), total_area_sqm (number), is_reservable (toggle), is_bookable (toggle), need_approval (toggle), status (dropdown)

#### Add/Edit Facility Modal

Fields: name, type (dropdown from FacilityType)

---

### UI Component Patterns

Ensure consistency across all screens by reusing these patterns:

**Page Header**

- Always includes: breadcrumb, page title, primary action button(s)
- Consistent spacing and alignment

**Data Tables**

- Sortable columns (click header to sort)
- Row hover highlight
- Pagination (10 / 25 / 50 per page)
- Empty state: illustration + message + CTA when no data exists

**Status Badges**

- Consistent color mapping across all entities:
  - ACTIVE / AVAILABLE → green (bg-emerald-50, text-emerald-700)
  - MAINTENANCE / RESTRICTED → amber (bg-amber-50, text-amber-700)
  - CLOSED / DISABLED → red (bg-red-50, text-red-700)
- Pill-shaped (rounded-full, px-2.5, py-0.5, text-xs, font-medium)

**Cards (Stats)**

- White background, subtle border or shadow
- Icon + label (muted text) + large number value
- 4-column grid on desktop, 2 on mobile

**Modals/Drawers**

- Overlay with backdrop blur
- Header with title + close button
- Body with form fields
- Footer with Cancel (secondary) + Save (primary) buttons
- Form validation indicators (required fields marked with \*)

**Filters Bar**

- Horizontal row above tables
- Search input (left), filter dropdowns (center), view toggle (right)
- Active filters shown as removable chips/tags

**Empty States**

- Centered illustration or icon
- Descriptive message
- CTA button (e.g., "Add your first project")

---

### Summary of Deliverables

1. **Host Admin Layout** — Sidebar, TopBar, Breadcrumb, Content Area shell
2. **Shared UI Components** — StatusBadge, StatCard, DataTable, Modal, Drawer, FilterBar, EmptyState, PageHeader
3. **Property Management Module** with:
   - Project List Page (table + card views, filters)
   - Project Detail Page (overview, buildings tab, facilities tab)
   - Building Detail Page (overview, floors tab)
   - Floor Detail Page (units table with filters)
   - Unit Detail Drawer (side panel)
   - All CRUD modals/forms (Project, Building, Floor, Unit, Facility)
4. **Mock Data** — Realistic dummy data following the ERD schema
5. **TypeScript Types** — All interfaces and enums from the ERD
