# Admin Portal (`@repo/admin-host` & Feature Modules) UI/UX Redesign Plan

> **Scope:** Internal staff & operations portal (`apps/admin-host`, all mounted feature modules under `apps/*`, and shared admin-friendly primitives in `packages/ui`). **No changes** to `apps/customer-app`, backend code, or core business logic.
> **Companion Document:** `docs/client-website-redesign-plan.md` (Customer Portal redesign — Phases 1–5 completed).
> **Status:** Discovery & Redesign Blueprint (Ready for review and phased execution)

---

## 1. Executive Summary & Objectives

The Admin Portal (`apps/admin-host` plus 11 mounted micro-frontend workspace packages) already supports deep end-to-end property operations: portfolio hierarchy, floor-plan editing, single & multi-day booking management, Magic QR login passes, customer/tenant directory, holding deposits, rental contracts, service agreements, full Thai invoice/receipt/memo billing, ERP voucher tracking, maintenance ticketing, support chat, announcements, analytics, documents, custom form templates, multi-organization switching, and granular RBAC.

However, because modules were built independently over time, the portal currently behaves like **15 separate mini-apps stitched behind a collapsed icon rail** rather than one cohesive, fast **Property Operations Command Center**.

### Core Redesign Goals
1. **Unify Brand & Fix Accessibility (Sibling Theme):** Adopt the same brand DNA as the redesigned Customer Portal (**Deep Forest Teal `#134E4A` + Refined Brass `#C6882B`**) in an operations-tuned, high-density variant (**"Architectural Operations"**) — eliminating the WCAG contrast failure (`#FFFFFF` on `#E7AE59` = **2.02:1**) and enabling full **Light / Dark / System** mode across every module.
2. **Action-First Daily Operations:** Replace 3 competing home/dashboard views (`/home`, `/workspace`, `/analytics`) with a single role-aware **Operations Command Center** that immediately surfaces what needs staff action right now (pending booking approvals, manual payment slips to verify, open maintenance tickets, unread chats, expiring leases/holds).
3. **Task-Oriented Information Architecture:** Reorganize 16 flat/confusing sidebar entries into **6 logical operational domains** with persistent expand/collapse state, mobile drawer support, TopBar breadcrumbs, Quick Create (`+`), Staff Notification Bell, and entity-aware `⌘K` search.
4. **Eliminate Cross-Module UI Drift:** Consolidate 18 duplicated `PageHeader`, `DataTable`, `ServerPagedTable`, `StatusBadge`, `FilterBar`, and `Pagination` components into one shared pattern in `@repo/ui`, and standardize list → detail → edit interaction patterns (eliminating random Dialog vs Page switches).
5. **Streamline Heavy Staff Workflows:** Decompose monolithic 1,400–3,100-line billing/property/tenant screens into guided, scannable layouts; bring **Live Room Availability** out of Analytics into Operations; unify **Agreements** (Holding Deposits → Rental Contracts → Service Agreements) into a coherent lifecycle flow.
6. **Zero Backend Breakage:** Phases 1–4 run cleanly on existing APIs; high-leverage backend enhancements (global entity search, server-side contract lifecycle filters, aggregated ops queue counts, multi-field customer/booking search) are formally specified in Section 9.

---

## 2. Visual Identity & Theme Strategy: Client vs. Admin

### Decision: Same Brand Family, Operational Variant ("Sibling Theme")

| Dimension | Customer Portal (`@repo/customer-app`) — *Warm Architectural Hospitality* | Admin Portal (`@repo/admin-host`) — *Architectural Operations* | Why |
|---|---|---|---|
| **Primary Brand Color** | Deep Forest Teal `#134E4A` (Dark: `#34B3A0`) | **Same:** Deep Forest Teal `#134E4A` (Dark: `#34B3A0`) | One unmistakable company product family; fixes the `2.02:1` white-on-gold contrast failure (Teal + White = **9.4:1 AAA**). |
| **Accent Color** | Refined Brass `#C6882B` (`--brass-soft`, `--brass-ink`) | **Same:** Refined Brass `#C6882B` (never white text on solid brass) | Preserves the product's signature gold/brass heritage safely for KPI highlights, active accents, and priority callouts. |
| **Shell Chrome** | Airy light top navigation bar (`#FAF9F6`) | **Deep Forest Charcoal Sidebar (`#0F1F1D`)** + crisp white TopBar | Staff often keep both Client & Admin tabs open side-by-side. A dark teal-charcoal sidebar gives instant tab recognition without clashing with the brand. |
| **Canvas Background** | Warm Alabaster `#FAF9F6` (cozy, hospitality feel) | **Crisp Neutral Mist `#F6F7F6`** (Dark: `#0D1211`) | Cooler neutral canvas reduces eye strain during 8-hour shifts and gives white data tables (`#FFFFFF`) sharper edge contrast. |
| **Density & Corner Radius** | Generous padding, `rounded-2xl` (`--radius: 0.75rem`), `max-w-7xl` | **Compact operational density**, `rounded-lg` (`--radius: 0.5rem`), fluid full-width tables + optional `Compact / Comfortable` row density | Staff scan 20–50 rows at a time; tables, timelines, and floor plans need maximum usable viewport. |
| **Dark Mode** | Full Light / Dark / System support | **Full Light / Dark / System support** (mount `AppThemeProvider` + toggle in TopBar/Profile menu) | Currently missing from `apps/admin-host/src/App.tsx`; requires removing hardcoded `bg-white`, `text-stone-900`, `border-stone-200`, and `#E7AE59` / `#D49A42`. |

### Admin Semantic Design Tokens (`apps/admin-host/src/index.css`)

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--background` | `#F6F7F6` | `#0D1211` | Main workspace canvas |
| `--card` / `--popover` | `#FFFFFF` | `#151D1B` | Tables, KPI cards, filter bars, drawers, dialogs |
| `--foreground` | `#141917` | `#F2F4F3` | Primary ink, headings, table cell values |
| `--muted` / `--secondary` | `#ECEFED` | `#1E2826` | Table headers, secondary pills, hover surfaces |
| `--muted-foreground` | `#5A6560` | `#95A39D` | Metadata, column headers, helper copy |
| `--border` / `--input` | `#DFE4E1` | `#273431` | Hairline table dividers, card borders, input strokes |
| `--primary` | `#134E4A` | `#34B3A0` | Primary buttons, active tab underlines, focus rings, key links |
| `--primary-foreground` | `#FFFFFF` | `#071A18` | Text/icons inside primary buttons (WCAG AAA) |
| `--accent` / `--accent-foreground` | `#E6F2F0` / `#134E4A` | `#18312E` / `#E6F2F0` | Selected table rows, soft badges, active pill fills |
| `--brass` / `--brass-soft` / `--brass-ink` | `#C6882B` / `#FDF5E6` / `#8A5A12` | `#E7AE59` / `#2B2313` / `#E7AE59` | Attention callouts, pending approvals, VIP/featured tags |
| `--sidebar` / `--sidebar-foreground` | `#0F1F1D` / `#B4C2BE` | `#081110` / `#9FB0AB` | Persistent left navigation rail |
| `--sidebar-accent` / `--sidebar-primary` | `#18302D` / `#34B3A0` | `#132624` / `#34B3A0` | Sidebar hover & active item highlight |
| `--success` / `--success-soft` | `#15803D` / `#ECFDF3` | `#4ADE80` / `#102619` | Paid, Confirmed, Active, Resolved |
| `--warning` / `--warning-soft` | `#B45309` / `#FFFBEB` | `#FBBF24` / `#2B210F` | Pending Approval, Expiring Soon, Payment Pending |
| `--info` / `--info-soft` | `#0369A1` / `#F0F9FF` | `#38BDF8` / `#0F2433` | Approved, Scheduled, Draft-ready, In Progress |
| `--destructive` / `--destructive-soft` | `#C53030` / `#FEF2F2` | `#F87171` / `#2E1414` | Overdue, Rejected, Cancelled, Critical Errors |

> **Typography & Numbers:** Keep `Plus Jakarta Sans` (already loaded in `@repo/ui`), enforce `tabular-nums` on all currency (`THB`), invoice numbers, dates, occupancy percentages, and KPI counts so vertical columns align cleanly.

---

## 3. Current-State Page-by-Page UX/UI Audit

Based on a full code audit of `apps/admin-host` and all 11 mounted workspace modules.

### 3.1 Global Shell, Navigation & Cross-Cutting Debt

| Area | Current Implementation | Identified UX / UI Issues |
|---|---|---|
| **Sidebar State & Width** | `AdminLayout.tsx` initializes `collapsed = true` (icon-only rail) on every reload; expanded width is `w-[19rem] sm:w-80` (`320px`). | Staff land on 15 unlabeled icons every session and lose `320px` when expanded. No `localStorage` persistence; no mobile slide-over drawer. |
| **Competing Dashboards** | 3 separate overview destinations: `/home` (`HomePage`, not even in sidebar), `/workspace` (`My workspace`, with `WorkspaceTabs` commented out & `WORKSPACE_CUSTOMERS_MOCK`), and `/analytics` (`Analytics & Reporting`). | Severe mental-model confusion: staff don't know where to start their day. `HomeModuleTabs` even has `const canShowDashboard = false;` leaving dead slide state. |
| **Sidebar Taxonomy** | 16 items across `main` + `lower` + `Organization settings`. Group `"Users"` contains child `"Users"` (`/tenants`) and `"User & access control"` (`/users/roles`). Contracts split across 3 separate items. `/integrations` renders a dead `PlaceholderPage`. | Duplicate `"Users"` labels, fragmented contract workflows, and a dead placeholder link erode staff trust. |
| **TopBar & History Strip** | `TopBar.tsx` has Hamburger + `GlobalSearchCombobox` + `UserProfileMenu`. Underneath, `HistoryNavigationFab` renders a separate row of hardcoded `#D49A42` back/forward arrows inside `<main>`. | Wastes vertical space with redundant browser back/forward arrows; **missing Staff Notification Bell**, **missing Quick Create (`+`)**, **missing Theme Switcher**, and **no TopBar Breadcrumbs**. |
| **Global Search (`⌘K`)** | `GlobalSearchCombobox` only filters static entries in `global-search-routes.json`. | Staff cannot type `"BK-2026"`, `"23-103"`, `"INV-..."`, or a tenant's name to jump straight to a record. |
| **Hidden Scrollbars** | `apps/admin-host/src/index.css` sets `scrollbar-width: none` and `display: none` on `main::-webkit-scrollbar`. | Desktop mouse/Windows users lose scroll position cues and drag handles on long tables and multi-section forms. |
| **Design Debt & Hardcoding** | **60+ files** hardcode `#E7AE59` / `#D49A42`; **20+ files** in `admin-host` alone hardcode `bg-white`, `text-stone-900`, `border-stone-200`. **18 duplicated** `PageHeader`, `DataTable`, `ServerPagedTable`, `StatusBadge`, `FilterBar`, and `Pagination` files exist across modules. | Dark mode is broken across most screens; every module has slightly different table padding, filter layouts, badge colors, and pagination bars. |
| **Module Sub-Nav Drift** | `AnalyticsShell` uses `#E7AE59` underline tabs; `CommunicationModuleLayout` has `"Module"` kicker text; `MaintenanceShell` says `"(paginated)"` in subtitle; `BillingLayout` has no sub-nav at all. | Feels like separate apps; important sub-pages like **Credit / Debit Notes (`/billing/memos`)** are effectively hidden. |

### 3.2 Module-by-Module Page Audit (All 15 Modules)

| Module & Routes | Current Screens | Key UX / UI Pain Points |
|---|---|---|
| **1. Home & Workspace**<br>`/home`, `/workspace/*` | `HomePage`, `WorkspaceOverviewPage`, `WorkspaceInventoryPage`, `WorkspacePeoplePage`, `WorkspaceBuilder` | `/home` shows 15+ equal-weight module metric cards (some showing `"Metrics unavailable"` or dummy fallback) with no prioritized **Action Queue**. `/workspace` uses `WORKSPACE_CUSTOMERS_MOCK` in its filter dropdown, comments out `WorkspaceTabs`, and hides inventory/people views. |
| **2. Analytics & Reporting**<br>`/analytics/*` | `OverviewPage`, `RevenueAnalyticsPage`, `BookingAnalyticsPage`, `BillingAnalyticsPage`, `RoomAvailabilityPage`, `ReportsPage` | `RoomAvailabilityPage` (interactive floor-plan availability + `CustomerRentFormDialog`!) is a **daily front-desk operational tool** buried inside Analytics. Hardcoded `#E7AE59` tab underlines & chart colors. |
| **3. Property Management**<br>`/properties/*` | `PropertyHierarchyPage` (`/overall`), `ProjectListPage`, `ProjectCreateWithAiPage`, `ProjectDetailPage`, `BuildingDetailPage`, `FloorDetailPage`, `UnitDetailPage` | Sidebar points to `/properties/overall` (`PropertyHierarchyPage` — a massive rowspan table with **no search, no filters, no inline create**!), hiding `ProjectListPage` (which has Card/Table toggle, Geo management, and AI Setup). Deep 4-level URLs require many clicks to reach a unit. `FloorDetailPage` (990+ lines) mixes metadata, unit table, and floor-plan editor. |
| **4. Booking & Reservation**<br>`/bookings/*` | `CustomerBookingsPage`, `CustomerBookingCreatePage`, `CustomerBookingDetailPage`, `CustomerBookingEditPage` | **Table-only view** — no calendar / daily timeline / room-grid schedule! Search only matches `bookingReference` (cannot search by customer name or unit!). Status changes require opening a 5-option radio modal instead of 1-click **Approve / Reject** actions on pending rows. Detail page lacks a clear lifecycle stepper & quick link to Magic QR / Chat. |
| **5. Users / Customers**<br>`/tenants/*` | `CustomerListPage`, `CustomerDetailPage`, `LeaseContractCreatePage`, `LeaseAgreementPreviewPage` | Labeled `"Users"` in sidebar while route is `/tenants` and UI says `"Customer"`. Search filter only passes `{ companyName: n }` — searching by email, phone, or individual first/last name fails! `CustomerDetailPage` (1,040 lines) packs profile, contracts, invoices, bookings, and documents into a dense layout. `LeaseContractCreatePage` sits under `/tenants/contracts/new` disconnected from the Contracts section. |
| **6. Service Contracts**<br>`/contracts/*` | `ContractsListPage`, `ContractCreatePage`, `ServiceOfferContractDetailPage`, `ServiceOfferContractEditPage` | List opens details in a lazy **Dialog** (`ContractDetailDialog`) while direct links open a full page — inconsistent navigation. Triggers N+1 `useQueries` calls (`getLilyUserById`, `getSvoServiceOfferById`) for every visible row. |
| **7. Holding Deposits**<br>`/holding-deposit-agreements/*` | `HoldingDepositListPage`, `HoldingDepositFormPage`, `HoldingDepositDetailPage` | Separate sidebar item disconnected from Rental Contracts. List only filters by exact `documentRef` and `status` (no customer/unit search, no `"Expiring within 7 days"` filter). No prominent **"Convert to Rental Contract"** handoff CTA on `ACTIVE` / `SIGNED` holds. |
| **8. Rental Contracts**<br>`/rental-service/*` | `RentalContractsListPage`, `RentalContractCreatePage`, `RentalContractDetailPage`, `RentalContractEditPage` | Separated from Service Contracts & Holding Deposits despite sharing the exact same leasing staff workflow. Lifecycle filter (`ACTIVE`, `EXPIRING_SOON`, `EXPIRED`) fetches **500 rows client-side** because the pageable API lacks a lifecycle filter. Also triggers N+1 `getLilyUserById` calls per row. |
| **9. Company Services**<br>`/service-offer/*` | `ServiceOfferListPage`, `ServiceOfferCreatePage`, `ServiceOfferDetailPage`, `ServiceOfferEditPage` | Subtitle exposes internal architecture (*"Data is stored in the Lily services API"*). Mixes Modal/Drawer CRUD (`ServiceOfferDetailDialog`, `ServiceOfferDocumentsDrawer`) with full-page routes. |
| **10. Billing & Payment**<br>`/billing/*` | `BillingInvoicesPage` (1,464 lines), `InvoiceFormPage` (2,758 lines), `TaxInvoiceFormPage` (3,092 lines), `TaxInvoiceDetailPage`, `BillingGeneratedReceiptDetailPage`, `MemoListPage`, `MemoFormPage`, `MemoDetailPage` | **Highest staff complexity area.** `BillingLayout` has no sub-nav tabs, burying **Credit/Debit Notes (`/billing/memos`)** and **Prefixes**. `PAYMENT_PENDING` manual bank-transfer slips have no dedicated verification queue (staff must filter and open modals one by one). Route aliases (`tax-invoice/new` → `InvoiceFormPage`) obscure the strict **Invoice (`INVOICE NO:`)** vs **Tax Invoice / Receipt (`TAX INVOICE NO:`)** distinction. Giant multi-thousand-line forms need a persistent split **Live Document Preview + Stepped Section Rail**. |
| **11. Maintenance & Service**<br>`/maintenance/*` | `MaintenanceInboxPage`, `MaintenanceUnitsPage`, `MaintenanceRequestCreatePage`, `MaintenanceTicketDetailPage` | Subtitle says `"(paginated)"`. Good table/card toggle, but lacks **priority/SLA aging badges**, quick filter tabs for `OPEN` vs `AWAITING_CUSTOMER_CONFIRMATION` (waiting on tenant charge approval), and side-by-side unit status toggle. |
| **12. Communication & Notification**<br>`/communications/*` | `ChatInboxPage`, `AnnouncementListPage` (1,229 lines) | Header kicker literally reads `"Module"`. `ChatInboxPage` hardcodes `status: "OPEN"`, has **no conversation search**, **no unread-only filter**, and **no right-hand Customer Context Panel** (active bookings, unpaid invoices, leases) so staff must open another tab to answer basic tenant questions. `AnnouncementListPage` jams table, preview drawer, and complex poll/CTA creator into one massive file. |
| **13. Documents & Form Templates**<br>`/documents`, `/additional-forms/*` | `DocumentsPage`, `AdditionalFormTemplatesPage`, `AdditionalFormTemplateEditorPage` | `/documents` forces multi-step entity browsing with no global search by filename/document type. `/additional-forms` uses technical copy (`"FRM templates"`) and hardcoded `bg-white border-stone-200`. |
| **14. Roles & Access Control**<br>`/users/roles/*` | `RoleListPage`, `RoleModuleBrowsePage` | Good role card/table baseline, but lacks user-count per role, permission search across modules, and visual diff before saving permission changes. |
| **15. Organizations, Settings & Profile**<br>`/organizations/*`, `/organization-settings/*`, `/profile` | `OrganizationsListPage`, `OrganizationCreatePage`, `OrganizationDetailPage`, `OrganizationSettingsPage`, `OrganizationSettingsEditPage`, `AdminUserProfilePage` | `OrganizationSettingsPage` (`SettingsPanel` / `SettingsRow`) is **clean and well-structured** — use it as the standard settings pattern! `AdminUserProfilePage` mixes staff identity with tenant-only billing fields (`tenantCompanyName`, `tenantTaxId`, `tenantBillingAddress`) without clear section separation. |

---

## 4. Admin Staff Personas & Daily Jobs-to-be-Done

Every screen should let staff finish their highest-frequency tasks in **≤ 3 clicks**, with clear keyboard shortcuts and zero tab-hopping.

| Staff Persona | Daily Jobs-to-be-Done | Primary Modules | Top Friction Removed by Redesign |
|---|---|---|---|
| **1. Front-Desk / Operations Coordinator** | Review & approve incoming bookings; check today's floor-plan availability; send Magic QR passes; reply to tenant chats; triage new maintenance requests. | Command Center, Bookings & Availability, Communications, Maintenance | Unified **Operations Action Queue**; 1-click Approve/Reject; Live Availability Grid right inside Bookings; Customer Context Drawer beside Chat. |
| **2. Leasing & Property Manager** | Maintain Projects → Buildings → Floors (Floor Plan Editor) → Units & Rates; issue Holding Deposits; convert holds to Rental/Service Contracts; renew expiring leases. | Properties, Agreements Hub, Customers, Company Services | Clean **Property Explorer** (searchable tree + quick jump to any unit); unified **Agreements Hub** with `Expiring Soon` filter & 1-click Hold → Contract conversion. |
| **3. Finance & Billing Officer** | Verify customer manual bank-transfer slips (`PAYMENT_PENDING`); issue Invoices (`INVOICE NO:`); record payments & generate Tax Invoices / Receipts (`TAX INVOICE NO:`); manage Overdue invoices, Credit/Debit Memos, and ERP voucher numbers. | Billing & Payments, Analytics (Revenue & Billing) | Tabbed Billing Workspace (`Invoices` · `Payment Queue` · `Tax Invoices / Receipts` · `Memos`); split-view slip verification drawer; clean Invoice vs Tax Invoice visual separation; sticky step-rail forms. |
| **4. Organization / System Admin** | Configure Organizations, company logo/stamp/signatory, invoice prefixes, staff roles & module permissions, document types, and additional form templates. | Organizations, Settings, Roles & Access, Documents, Form Templates | Unified **Administration** section; consistent `SettingsPanel` layout; permission search & bulk module toggles; clean separation of Staff Profile & E-Signature. |

---

## 5. Redesigned Information Architecture & Navigation

### 5.1 Sidebar Structure — 6 Operational Domains (RBAC-Compatible)

All existing `ModuleId` permissions and URL paths remain **100% backward-compatible**. Only the visual grouping, labels, and default landing flows are cleaned up:

```
┌──────────────────────────────────────────────────────────┐
│ [Org Tile]  Organization Switcher                  [⇅]  │
├──────────────────────────────────────────────────────────┤
│ OVERVIEW                                                 │
│  ● Home (Command Center)           /home                 │
│  ○ Analytics & Reports             /analytics            │
│                                                          │
│ OPERATIONS                                               │
│  ○ Bookings & Availability         /bookings    [badge]  │
│  ○ Maintenance                     /maintenance [badge]  │
│  ○ Communications                  /communications [•]   │
│                                                          │
│ PORTFOLIO                                                │
│  ○ Properties                      /properties           │
│  ○ Company Services                /service-offer        │
│                                                          │
│ CUSTOMERS & AGREEMENTS                                   │
│  ○ Customers & Users               /tenants              │
│  ○ Agreements                      /rental-service ▾     │
│      ├─ Rental Contracts           /rental-service       │
│      ├─ Service Agreements         /contracts            │
│      └─ Holding Deposits           /holding-deposit-...  │
│                                                          │
│ FINANCE                                                  │
│  ○ Billing & Payments              /billing     [badge]  │
│      ├─ Invoices & Receipts        /billing              │
│      └─ Credit / Debit Notes       /billing/memos        │
│                                                          │
│ ADMINISTRATION                                           │
│  ○ Documents                       /documents            │
│  ○ Form Templates                  /additional-forms     │
│  ○ Roles & Access                  /users/roles          │
│  ○ Organizations (Super Admin)     /organizations        │
│  ○ Organization Settings           /organization-settings│
├──────────────────────────────────────────────────────────┤
│ [◁] Collapse sidebar                                     │
└──────────────────────────────────────────────────────────┘
```

### 5.2 Key Shell Improvements
- **Smart Default & Persistence:** Sidebar defaults to **expanded (`248px`)** on desktop (`≥ 1280px`), **collapsed (`68px` icon rail with tooltips)** on tablet (`1024–1279px`), and a **slide-over Drawer** on mobile (`< 1024px`). User's manual toggle is saved to `localStorage`.
- **Clean TopBar (`56px` height, sticky):**
  - **Left:** Sidebar toggle + **Dynamic Breadcrumbs** (replaces the wasted `HistoryNavigationFab` strip!).
  - **Center:** **Enhanced `⌘K` Command Palette** (Pages + Quick Actions + Entity Search).
  - **Right:** **`+ Quick Create` menu** (New Booking, New Invoice, New Rental Contract, New Holding Deposit, New Maintenance Ticket, New Announcement) · **Staff Notifications Bell** (with live unread badge) · **Theme Switcher** (`Light / Dark / System`) · **User Profile Menu**.
- **Retire Dead / Duplicate Chrome:**
  - Hide `/integrations` (`PlaceholderPage`) from navigation until a real integration feature exists.
  - Consolidate `/workspace` into `/home` as a `"Customize Layout"` view toggle (keeping `/workspace` & `/workspace/builder` routes working for deep links and power users).
  - Change Property Management's default nav link from `/properties/overall` (filterless rowspan table) to `/properties` (full Project Directory with a `"Hierarchy Tree"` tab right inside!).

---

## 6. Business Flow, Staff User Flow & Screen Flow Architecture

### 6.1 Daily Operations Command Flow (Entry Point)

```mermaid
flowchart TD
    LOGIN[Staff Sign-In\n@repo/auth-ui] --> HOME[Operations Command Center\n/home]
    HOME --> Q1[Pending Booking Approvals\nApprove / Reject in 1 click]
    HOME --> Q2[Manual Payment Slips\nVerify Slip -> Mark Paid -> Receipt]
    HOME --> Q3[Open Maintenance Tickets\nTriage / Propose Charge / Complete]
    HOME --> Q4[Unread Tenant Chats\nReply with Customer Context]
    HOME --> Q5[Expiring Holds & Leases\nExtend / Convert / Renew]
    HOME --> QC[+ Quick Create / Cmd+K\nJump to any Customer, Unit, Booking, Invoice]
```

### 6.2 Booking Approval → Payment Verification → Tax Invoice (Receipt) Flow

```mermaid
flowchart LR
    B1[Customer Submits Booking\nor Staff Creates Booking] --> B2{Requires Approval?}
    B2 -->|Yes| B3[PENDING_APPROVAL\nAppears in Command Center\n& Bookings Pending Tab]
    B3 -->|1-Click Approve| B4[APPROVED\nInvoice Auto-Issued\nINVOICE NO:]
    B3 -->|Reject + Reason| B5[REJECTED]
    B2 -->|No| B4
    B4 --> B6{Payment Method}
    B6 -->|Payni Online| B7[Webhook Marks PAID]
    B6 -->|Manual Bank Transfer| B8[PAYMENT_PENDING\nAppears in Billing\nVerification Queue]
    B8 -->|Staff Reviews Slip Drawer| B9{Slip Valid?}
    B9 -->|Approve Payment| B7
    B9 -->|Reject + Note| B4
    B7 --> B10[CONFIRMED / PAID\nGenerate Tax Invoice / Receipt\nTAX INVOICE NO:]
    B10 --> B11[Optional: Send Magic QR Pass\n& Sync ERP Voucher]
```

### 6.3 Leasing Lifecycle Flow (Unit → Holding Deposit → Rental / Service Contract → Recurring Billing)

```mermaid
flowchart LR
    L1[Properties\nProject -> Building -> Floor -> Unit\nSet Rentable / Bookable & Floor Plan] --> L2[Customer Record\nKYC, Company Tax ID, Billing Address]
    L2 --> L3[Holding Deposit Agreement\nDRAFT -> ACTIVE -> SIGNED\nTrack Hold Expiry Countdown]
    L3 -->|1-Click Convert| L4[Rental Contract\nUnit, Term, Deposit, Billing Cycle\nAuto-prefilled from Hold]
    L2 --> L5[Service Agreement\nCompany Services + Add-on Forms]
    L4 --> L6[Recurring Invoices\nINVOICE NO: -> Paid -> TAX INVOICE NO:]
    L5 --> L6
    L4 -->|<= 30 Days Left| L7[Expiring Soon Alert\nRenew / Close Out]
```

### 6.4 Maintenance Triage & Cost-Share Billing Flow

```mermaid
flowchart LR
    M1[Ticket Submitted\nby Tenant or Staff] --> M2[OPEN\nAppears in Maintenance Inbox\n& Command Center]
    M2 --> M3[Staff Inspects & Updates\nIN_PROGRESS\nOptional: Mark Unit Maintenance]
    M3 --> M4{Chargeable to Tenant?}
    M4 -->|Yes| M5[Propose Charge\nFee Type % Split\nAWAITING_CUSTOMER_CONFIRMATION]
    M5 -->|Tenant Confirms| M6[Generate Maintenance Invoice\nINVOICE NO:]
    M6 -->|Paid| M7[Tax Invoice / Receipt\nTAX INVOICE NO:]
    M4 -->|No / Included| M8[RESOLVED / COMPLETED]
    M7 --> M8
```

---

## 7. Shared Admin UI Component System (`@repo/ui` Consolidation)

Before redesigning individual modules, standardize these 6 core patterns in `packages/ui` so all 15 modules look, behave, and scale identically:

| Shared Pattern | Replaces | Standard Behavior |
|---|---|---|
| **`AdminPageShell` & `PageHeader`** | 7 duplicate `PageHeader.tsx` files + ad-hoc headers in `AnalyticsShell`, `CommunicationModuleLayout`, `MaintenanceShell` | Consistent H1 (`text-xl sm:text-2xl font-semibold`), concise 1-line operational subtitle (no `"Module"` / `"(paginated)"` / `"Lily API"` leaks), right-aligned primary CTA + secondary actions, optional sub-navigation tabs. |
| **`AdminDataTable` + `TableToolbar`** | 2 `DataTable.tsx`, 2 `ServerPagedTable.tsx`, 4 custom `Pagination` wrappers, 2 `FilterBar.tsx` | Unified sticky header, `tabular-nums` alignment, inline search + pill status filters + active filter chips, density toggle (`Comfortable` / `Compact`), consistent `TableSkeletonRows`, unified `EmptyState` & `ErrorState`, single `@repo/ui` `Pagination`. |
| **`StatusPill`** | Ad-hoc `statusBadgeClass` maps in 12+ files | Strict semantic mapping using CSS tokens (`success`, `warning`, `info`, `destructive`, `neutral`, `brass`) with subtle dot + readable label (AA contrast in Light & Dark modes). |
| **`KpiStrip`** | Inconsistent metric card grids across Home, Bookings, Billing, Analytics | Clean 4-column interactive KPI strip (click any KPI to filter the table below, with subtle top/left accent bar and clear active ring). |
| **`DetailWorkspaceLayout`** | Mismatched detail pages (`CustomerBookingDetailPage`, `CustomerDetailPage`, `RentalContractDetailPage`, `TaxInvoiceDetailPage`) | Standard **Summary Header Card** (Title, Reference, StatusPill, Lifecycle Stepper, Primary Actions) + **2-Column Content** (Left: main details/tabs; Right: sticky 320px Quick Facts, Linked Records, Activity/Documents). |
| **Clear CRUD Convention** | Mixed Dialog vs Page patterns across modules | **Rule:** Quick edits & status actions (< 6 fields) → **Slide-over Drawer / Dialog**; Complex records, multi-step forms, & detail workspaces → **Full Page** with clean back-link breadcrumb. |

---

## 8. Screen-by-Screen Redesign Specifications

### 8.0 Post-Login Organization Selection & Workspace Switcher (`/select-organization`) — Step 0 / First Deliverable
- **Problem:** After signing in as an admin/staff user, `useOrganizationSwitcher` currently silently auto-picks `orgs[0]` (or an old cookie) with zero confirmation, risking edits against the wrong organization. In-app switching is tucked behind a collapsed icon-only dropdown using an off-brand blue-indigo tile, fake `GripVertical` drag handles, and no real organization logos.
- **Redesigned Flow (`SelectOrganizationPage` + `RequireSelectedOrganization`):**
  - **Fresh Admin Login → Dedicated Workspace Selector (`/select-organization`):**
    - Full-viewport, distraction-free architectural canvas with a Deep Forest Charcoal top bar (user badge, Theme switcher, Sign out, and `"Back to workspace"` when invoked via `?switch=1`).
    - **Smart Auto-Enter:** If the staff account belongs to **exactly 1 organization** (and didn't explicitly open `?switch=1`), auto-select it smoothly and enter the destination immediately without an extra click.
    - **Multi-Organization Cards:** Sorted with **Current / Last-used** first (highlighted with a refined Brass `"Last used"` badge), displaying the real `org.logoUrl` (via authenticated file fetch with silent Deep Forest Teal monogram fallback), organization name, workspace `code` pill, registered address / contact email / tax ID metadata, and a clear `"Enter workspace →"` affordance.
    - **Fast Search & Keyboard Navigation:** Instant search by name, code, email, or address (focus via `/`), plus `↑` / `↓` + `Enter` selection for power users.
    - **Zero-Org & Platform Admin Controls:** Empty state with `"+ Create your first organization"` for platform admins (and footer shortcuts to `/organizations/new` and `/organizations`).
  - **Upgraded Sidebar Workspace Switcher (`SidebarOrganizationSwitcher` & `OrganizationSwitcherShared`):**
    - Replaces the blue-indigo gradient tile with real `org.logoUrl` + Deep Forest Teal monogram fallback, removes fake `GripVertical` icons, adds inline quick search when `orgs.length > 5`, and includes a `"All workspaces…"` link to `/select-organization?switch=1`.
  - **Session Scope:** Confirmation is tracked per browser session & signed-in user (`sessionStorage`) alongside the existing `organization_id` cookie — page refreshes stay seamlessly inside the chosen organization, while logout / fresh login cleanly prompts multi-org admins to confirm their workspace.

### 8.1 Operations Command Center (`/home` & `/workspace`)
- **Greeting & Today Bar:** `"Good morning, [Name]"` + active Organization pill + Date + Quick Create shortcuts (`+ Booking`, `+ Invoice`, `+ Rental Contract`, `+ Maintenance`).
- **Priority Action Queue (Top Half — Role-Filtered by `allowedModules` & permissions):**
  - 4 actionable queue cards with live counts & direct deep-links:
    1. **Bookings Awaiting Approval** (`PENDING_APPROVAL`) → click opens `/bookings?status=PENDING_APPROVAL`
    2. **Payments to Verify** (`PAYMENT_PENDING` manual slips) → click opens `/billing?status=PAYMENT_PENDING`
    3. **Open Maintenance Tickets** (`OPEN` / `IN_PROGRESS`) → click opens `/maintenance?status=OPEN`
    4. **Unread Tenant Chats** → click opens `/communications/chats`
- **Operational Glance (Middle):**
  - Left: **Today's Check-ins & Bookings** timeline + **Expiring Holds & Contracts (≤ 30 days)** list.
  - Right: **Pinned KPIs / Custom Workspace Widgets** (reuses `SavedWorkspaceLayoutView`, with `"Customize layout"` button opening `/workspace/builder` cleanly — and **remove `WORKSPACE_CUSTOMERS_MOCK`** in favor of real customer search!).
- **Module Directory (Collapsible Bottom Section):** Favorites + All Allowed Modules (compact 4-column cards for quick discovery without dominating the screen).

### 8.2 Properties Portfolio (`/properties/*`)
- **Unified Properties Hub (`/properties`):**
  - Top view tabs: `Projects` (default Card/Table view) · `Hierarchy Tree` (`/properties/overall`, upgraded with search by project/building/unit code, status filter, and collapse/expand tree instead of a flat rowspan wall!) · `Locations (Countries & Cities)` (prominent tab/sheet instead of hidden header buttons).
  - Prominent **`AI Project Setup`** secondary CTA button (`Sparkles` icon) right beside **`+ New Project`**.
- **Interactive Context Breadcrumb Bar on Detail Pages (`Project → Building → Floor → Unit`):**
  - Every level shows a sibling switcher dropdown in the breadcrumb (e.g., switch from *23rd Floor* to *14th Floor* in 1 click without backtracking!).
- **Floor Detail & Floor Plan Editor (`FloorDetailPage`):**
  - Clean 3-tab layout: `Units` | `Floor Plan Editor` (full-bleed expandable canvas mode!) | `Documents & Notes`.
  - Unit table shows clear `Bookable` / `Rentable` / `Day Pass` capability pills and hourly/monthly rates in `tabular-nums`.
- **Unit Detail (`UnitDetailPage`):**
  - 2-column `DetailWorkspaceLayout`: Left = Photo Gallery + Pricing & Day Pass Packages + Current Occupancy/Bookings/Contracts; Right = Status Quick-Toggle, Specs Card, Mini Floor-Plan Locator, Documents.

### 8.3 Bookings & Live Availability (`/bookings/*` + Room Availability)
- **Unified View Switcher at Top of `/bookings`:**
  - `Bookings List` | `Room Availability & Floor Plan` (surface `RoomAvailabilityPage` directly here as well as keeping `/analytics/room-availability` working!) | `Daily Schedule` (grouped by date/room).
- **Interactive KPI Filter Strip:** `All` · `Pending Approval` (amber/brass highlight) · `Approved (Awaiting Pay)` · `Confirmed` · `Cancelled / Rejected`.
- **Fast Triage Row Actions:**
  - On `PENDING_APPROVAL` rows: inline **`Approve`** (primary) and **`Reject`** (ghost destructive) buttons directly in the row — no extra clicks into a 5-option radio modal!
  - On `CONFIRMED` rows: quick **`Send QR Pass`** & **`View Invoice`** actions.
- **Booking Detail (`CustomerBookingDetailPage`):**
  - Visual **Status Stepper** (`Requested` → `Approved` → `Paid & Confirmed` → `Completed`).
  - Left column: Schedule & Multi-Day Room Breakdown, Small Services / Add-ons, Documents.
  - Right sticky column: **Customer Card** (with 1-click link to Customer Detail & Chat), **Billing Summary Card** (linked Invoice `INVOICE NO:` + Paid Receipt `TAX INVOICE NO:` + Pay/Verify action), **Magic QR Pass** card.

### 8.4 Customers & Users (`/tenants/*`)
- **Clear Naming:** Rename sidebar label from `"Users"` → **`Customers & Users`** (distinguishing it cleanly from **`Roles & Access`**).
- **Upgraded Directory (`CustomerListPage`):**
  - Unified search bar (Name, Company, Email, Phone — backed by API-3; clearly indicates current match fields until API ships).
  - Filter pills: `All` · `Individual` · `Corporate` · `Active` · `Inactive / Blacklisted`.
  - Clean row layout showing Avatar/Initials, Name + Company subtitle, Email/Phone, Role badge, Active Contracts count pill, and expandable quick-summary or direct click to detail.
- **Customer 360° Detail (`CustomerDetailPage`):**
  - Compact **Identity Header** (Avatar, Name, Type badge, Status pill, Organization Role, Actions: Edit, Verify OTP, Change Role, Credentials, Message Customer).
  - Clean horizontal **Tabs** with count badges: `Overview & KYC` | `Contracts & Holds` (Rental + Service + Holding Deposits unified!) | `Bookings` | `Billing & Invoices` | `Documents`.
  - Quick CTA inside Contracts tab: **`+ New Rental Contract`**, **`+ New Service Agreement`**, **`+ New Holding Deposit`** (pre-filling the customer!).

### 8.5 Agreements Hub (`/rental-service`, `/contracts`, `/holding-deposit-agreements`)
- **Shared Sub-Navigation Strip Across All 3 Routes:**
  - `Rental Contracts` | `Service Agreements` | `Holding Deposits` — so leasing staff move seamlessly between all 3 agreement types without jumping back to the sidebar.
- **Lifecycle Pipeline Filter Chips:**
  - Rental & Service Contracts: `All` · `Active` · `Expiring ≤ 30d` (amber warning badge) · `Upcoming` · `Expired`.
  - Holding Deposits: `All` · `Draft` · `Active` (with hold-end countdown pill) · `Signed` · `Forfeited / Cancelled`.
- **1-Click Workflow Handoffs:**
  - On Holding Deposit detail (`ACTIVE` / `SIGNED`): prominent **`Convert to Rental Contract →`** CTA that opens `/rental-service/new` prefilled with customer, unit, and deposit amount.
  - On all Agreement details: unified **2-column `DetailWorkspaceLayout`** with Contract Terms, Payment Schedule / Linked Invoices, Extension History, PDF Preview/Download, and Documents.
- **Company Services Catalog (`/service-offer/*`):**
  - Clean catalog cards/table with pricing, billing cycle, active contract count, and AI PDF/DOCX Service Import highlighted cleanly. Remove internal `"Lily services API"` text.

### 8.6 Billing & Payment (`/billing/*`) — Strict Domain Compliance

> **Mandatory Terminology & Domain Mapping (Preserved 100%):**
> - **Invoice** (`invc_tax_invoice` / `lily-tax-invoice-api`) → UI label **`Invoice`**, field **`Invoice number`**, document preview header **`INVOICE NO:`**, edited in **`InvoiceFormPage.tsx`**.
> - **Tax Invoice / Receipt** (`invc_receipt` / `lily-receipt-api`) → UI label **`Tax Invoice`** (or **`Tax Invoice / Receipt`**), field **`Tax invoice number`**, document preview header **`TAX INVOICE NO:`**, created/edited in **`TaxInvoiceFormPage.tsx`**.

- **Add Billing Sub-Navigation Tabs in `BillingLayout.tsx`:**
  1. `All Invoices` (`/billing`)
  2. `Payment Verification Queue` (`/billing?status=PAYMENT_PENDING` — prominent count badge when customers have uploaded manual transfer slips!)
  3. `Credit / Debit Notes` (`/billing/memos`)
  4. Header utility button: **`Invoice Prefixes`** (`InvoicePrefixManagerDialog`).
- **Interactive Financial KPI Strip on `/billing`:**
  - `Total Unpaid (Issued)` · `Overdue` (red accent) · `Awaiting Slip Review` (amber/brass accent) · `Paid (This Period)` (green accent). Clicking any KPI filters the table immediately.
- **Manual Payment Slip Verification Drawer:**
  - Clicking **`Verify Slip`** on a `PAYMENT_PENDING` invoice opens a clean split drawer showing the customer's uploaded bank-transfer slip image side-by-side with Invoice No., Amount Due, Transfer Reference, and **`Confirm Payment & Generate Tax Invoice`** / **`Reject Slip`** actions.
- **Clean Split-Screen Invoice & Tax Invoice Editors (`InvoiceFormPage` & `TaxInvoiceFormPage`):**
  - Preserve completely separate form pages, schemas, and validation rules!
  - Upgrade visual ergonomics: **Left sticky step progress rail** (`1. Document & Seller` → `2. Customer` → `3. Line Items & Tax` → `4. Signatures & Notes`), **Sticky bottom action bar** (`Save Draft`, `Issue Invoice` / `Generate Tax Invoice`, `Live Total`), and a **toggleable Live Document Preview** pane (`INVOICE NO:` vs `TAX INVOICE NO:`) so finance staff verify print layout in real time without scrolling 3,000px.
- **Clear Document Linkage on Detail Pages:**
  - `TaxInvoiceDetailPage` (Invoice) clearly links to its generated **Tax Invoice / Receipt (`TAX INVOICE NO:`)** and any **Credit / Debit Memos**, plus ERP Voucher badge and Payment Transactions timeline.

### 8.7 Maintenance & Service (`/maintenance/*`)
- **Clean Header & Tabs:** `Ticket Queue` (`/maintenance`) | `Maintenance Units` (`/maintenance/units`) — remove `"(paginated)"` from subtitle.
- **Triage-Focused Ticket Queue:**
  - Status pills with live counts: `All` · `Open` · `In Progress` · `Awaiting Customer Approval` (amber highlight!) · `Completed / Resolved`.
  - Each row shows: Ticket #, Title, clickable Property Location (`Building · Floor · Unit`), Requester, **Age / Time Open** (`2d ago`), Fee Split / Proposed Charge pill, and StatusPill.
  - Keep both **Table** and **Card** views cleanly styled with design tokens.
- **Ticket Detail (`MaintenanceTicketDetailPage`):**
  - Visual 5-step progress bar (`Submitted` → `In Progress` → `Charge Proposed` → `Customer Confirmed` → `Resolved`).
  - Dedicated **Cost & Billing Card** (Total Job Cost, Tenant Share %, Proposed Charge status, linked Maintenance Invoice / Receipt).

### 8.8 Communications (`/communications/*`)
- **Clean Header:** Remove `"Module"` kicker; clean tabs `Chats` (with unread badge) | `Announcements`.
- **Upgraded Support Chat Inbox (`ChatInboxPage`):**
  - **3-Pane Split Desk (Desktop):**
    1. **Left (`300px`):** Search conversations + `Open` / `Unread` / `All` / `Closed` filter tabs + conversation rows with customer avatar, unread count badge, and relative timestamp.
    2. **Center (Flexible):** Active chat thread, service request cards, and composer.
    3. **Right (Collapsible `300px` Customer Context Panel):** Automatically shows the selected customer's profile summary, active Bookings, active Leases/Holds, and unpaid Invoices with 1-click links — eliminating constant tab-switching!
- **Announcements (`AnnouncementListPage`):**
  - Clean audience targeting pills (`All`, `Project`, `Building`, `Floor`, `Unit`), clear `Priority` (`Normal`, `Important`, `Urgent`) and `Effective Status` (`Draft`, `Scheduled`, `Active`, `Expired`) badges, plus a **Live Customer Preview Card** inside the Create/Edit Drawer showing exactly how tenants will see the announcement (including Poll/Ack/CTA buttons).

### 8.9 Analytics & Reporting (`/analytics/*`)
- Replace hardcoded `#E7AE59` tab underlines and chart fills with semantic tokens (`--primary`, `--brass`, `--chart-1..5`) so charts work crisply in both Light & Dark mode.
- Standardize the global Date Range & Property Filter bar at the top of `AnalyticsShell` so filters stay visible while switching tabs (`Overview`, `Revenue`, `Bookings`, `Billing`, `Room Availability`, `Reports`).
- Add quick **Export CSV / Print Summary** actions on `ReportsPage` and clickable chart drill-downs to the underlying Bookings/Billing tables.

### 8.10 Administration (`Documents`, `Form Templates`, `Roles & Access`, `Organizations`, `Settings`, `Profile`)
- **Document Management (`/documents`):** Add quick search bar and document-type filter pills above the structured explorer; keep consistent token surfaces.
- **Form Templates (`/additional-forms`):** Replace technical `"FRM templates"` copy with `"Contract & Service Form Templates"`; remove hardcoded `bg-white border-stone-200`.
- **Roles & Access (`/users/roles`):** Add module search & `"Select all in module"` toggles inside the permission matrix; display assigned staff count per role (once API-7 ships).
- **Organizations (`/organizations`) & Settings (`/organization-settings`):** Adopt `OrganizationSettingsPage`'s crisp `SettingsPanel` / `SettingsRow` design across Organization Detail & Create screens.
- **Staff Profile (`/profile`):** Split into clean tabs: `Staff Identity` | `E-Signature & Stamp` (for signing invoices/receipts) | `Preferences (Theme)` — hiding tenant-only tax fields unless viewing a tenant user (`/profile/:userId`).

---

## 9. Backend API & Data Enhancement Requests

> **Constraint:** Backend code and business logic are **not** modified by this frontend redesign. Phases 1–4 ship cleanly using current APIs. Below is the prioritized backend request list to unlock maximum staff speed and remove frontend workarounds.

### Priority P0 — Highest Staff Productivity Impact
| # | Requested Endpoint / Enhancement | Current Limitation | Admin UX Impact Unlocked |
|---|---|---|---|
| **ADMIN-API-1** | **Global Entity Quick-Search**<br>`GET /api/v1/admin/search?q={query}&limit=5` returning grouped matches across `customers[]`, `units[]`, `bookings[]`, `invoices[]`, `contracts[]`, `tickets[]`. | `⌘K` (`GlobalSearchCombobox`) only searches static route titles from JSON. | Staff can press `⌘K`, type `"23-103"`, `"BK-4136"`, or `"Somchai"` and jump directly to the record in < 2 seconds. |
| **ADMIN-API-2** | **Aggregated Operations Command Center Summary**<br>`GET /api/v1/admin/command-center/summary` returning `{ pendingBookingApprovals, paymentPendingInvoices, overdueInvoices, openMaintenanceTickets, awaitingChargeConfirmTickets, unreadSupportChats, expiringHolds30d, expiringContracts30d, todayBookings[] }`. | `/home` fires 12+ separate summary calls per module (some falling back to dummy data), and TopBar/Sidebar cannot show live pending action badges without over-fetching. | Instant sub-second Command Center load + live operational badges on Sidebar (`Bookings`, `Billing`, `Maintenance`, `Chats`) and TopBar Notification Bell. |
| **ADMIN-API-3** | **Multi-Field Customer & Booking Search**<br>Enhance `POST /api/v1/tnnt/customers/pageable` (`filter.search` matching `firstName`, `lastName`, `companyName`, `email`, `phone`, `username`) and `POST /api/v1/bookings/pageable` (`filter.search` matching `bookingReference`, `customerName`, `customerEmail`, `unitName`, `unitCode`). | Customer search only filters `companyName`; Booking search only filters `bookingReference`. | Staff can find any customer or booking by name, email, phone, or room code immediately. |
| **ADMIN-API-4** | **Embedded Customer & Service Summary on Contract Lists**<br>Include `customerFullName`, `customerEmail`, `unitLabel`, `buildingName`, and `serviceNames[]` directly in `POST /api/v1/contracts/pageable` and `POST /api/v1/rental-contracts/pageable`, plus server-side `lifecycleStatus` filter (`ACTIVE`, `UPCOMING`, `EXPIRING_SOON`, `EXPIRED`) and `search`. | `ContractsListPage` and `RentalContractsListPage` fire **N+1 `getLilyUserById` / `getSvoServiceOfferById` requests** per row, and Rental Contracts fetches **500 rows client-side** to filter by lifecycle status! | 5–10x faster Agreement tables, accurate server pagination, and instant `Expiring Soon` filtering. |

### Priority P1 — Workflow Speed & Context
| # | Requested Endpoint / Enhancement | Current Limitation | Admin UX Impact Unlocked |
|---|---|---|---|
| **ADMIN-API-5** | **Staff Notification Feed & Real-Time Events**<br>`GET /api/v1/admin/notifications/pageable`, `PATCH /api/v1/admin/notifications/{id}/read`, `POST /api/v1/admin/notifications/read-all` (events: new booking request, manual payment slip uploaded, maintenance ticket created/confirmed, new tenant message). | Admin TopBar has no notification center; staff must manually refresh each module to spot new work. | Live Bell popover in Admin TopBar so urgent requests are never missed. |
| **ADMIN-API-6** | **Support Chat Filters & Customer Context Snapshot**<br>Allow `search`, `unreadOnly`, and `status: ALL/OPEN/CLOSED` on `POST /api/v1/comm/support-conversations/pageable`; add `GET /api/v1/admin/customers/{userId}/quick-context` returning active bookings, contracts, holds, and unpaid invoice total. | `ChatInboxPage` hardcodes `status: "OPEN"`, has no search/unread filter, and no customer context sidebar. | Complete 3-pane support desk — staff resolve tenant questions without opening 4 tabs. |
| **ADMIN-API-7** | **Holding Deposit Search & Expiring Filter + Role User Counts**<br>Add `search` (customer name, unit code, documentRef) and `expiringWithinDays` to holding deposit pageable API; include `assignedUserCount` on `POST /api/v1/roles/pageable`. | Holding deposits only filter by exact `documentRef`; Roles list doesn't show how many staff hold each role. | Proactive hold follow-up & safer RBAC administration. |
| **ADMIN-API-8** | **Global Document Search**<br>Add `POST /api/v1/docu/documents/search` accepting `{ query, documentTypeId?, businessArea? }`. | `DocumentsPage` requires drilling into a specific business area and record before finding a file. | Staff can locate any signed PDF, ID copy, or slip across the organization in seconds. |

### Priority P2 — Analytics & Bulk Operations
| # | Requested Endpoint / Enhancement | Current Limitation | Admin UX Impact Unlocked |
|---|---|---|---|
| **ADMIN-API-9** | **Bulk Actions on Bookings & Invoices**<br>`POST /api/v1/bookings/bulk-status` (approve multiple pending bookings) and `POST /api/v1/billing/tax-invoices/bulk-export` (ZIP/CSV). | Staff must approve bookings and export invoices one-by-one. | High-volume month-end billing & event-day booking throughput. |
| **ADMIN-API-10** | **Workspace Real Customer Filter & Server-Saved Preferences**<br>Back `WorkspaceCustomerFilter` with real customer lookup and persist sidebar/table density preferences per staff user (`GET/PUT /api/v1/me/ui-preferences`). | `WorkspaceOverviewPage` currently imports `WORKSPACE_CUSTOMERS_MOCK`; UI preferences are local only. | Clean real-data workspace & consistent staff preferences across devices. |

---

## 10. Phased Implementation Roadmap

Each phase is independently shippable, verifiable via `yarn typecheck` and `yarn workspace @repo/admin-host build`, and keeps `apps/customer-app` untouched.

### Phase 1 — Design Foundation, Post-Login Organization Selector, Sibling Theme & Unified Shell
- **Phase 1A — Post-Login Organization Selection & Workspace Switcher (First Deliverable):**
  - Build dedicated `/select-organization` full-screen Workspace Picker (`SelectOrganizationPage`) with smart 1-org auto-enter, multi-org cards with real `logoUrl` + Deep Forest Teal monogram fallback, `"Last used"` sorting, instant search, keyboard navigation (`↑`/`↓`/`Enter`), and platform-admin create/manage footer shortcuts.
  - Guard `<AdminLayout />` with `RequireSelectedOrganization` + `<AdminOrgSessionSync />` so fresh admin logins confirm their active workspace before entering `/home` while page reloads remain seamless (zero impact on `customer-app`).
  - Upgrade `SidebarOrganizationSwitcher` & `OrganizationSwitcherShared` (real org logo support, remove blue-indigo gradient & fake drag handles, add inline search + `"Switch workspace…"` link).
- **Phase 1B — Sibling Theme & Unified Shell:**
  - Define **"Architectural Operations"** Light + Dark CSS tokens in `apps/admin-host/src/index.css` (leaving `customer-app` overrides untouched).
  - Export `AppThemeProvider` & `ThemeMenu` from `@repo/ui`, mount `AppThemeProvider` in `apps/admin-host/src/App.tsx`, and add Theme Switcher (`Light / Dark / System`) to `TopBar` and `SelectOrganizationPage`.
  - Rebuild `AdminLayout`, `Sidebar`, and `TopBar`:
    - Reorganize `sidebar-nav-structure.ts` into the **6 Operational Domains** (all `ModuleId` gates preserved; hide dead `/integrations` placeholder; point Properties to `/properties`).
    - Persist sidebar expand/collapse in `localStorage` (`256px` expanded / `68px` collapsed, default expanded on desktop) + mobile slide-over drawer.
    - Replace `HistoryNavigationFab` strip with clean **TopBar Dynamic Breadcrumbs**, **`+ Quick Create` menu**, and **Theme Toggle**.
    - Restore clean thin custom scrollbars on `<main>`.

### Phase 2 — Operations Command Center (`/home` & `/workspace`)
- Redesign `HomePage` into the role-aware **Operations Command Center** (Priority Action Queue + Today's Check-ins + Expiring Holds/Contracts + Collapsible Module Directory).
- Replace `WORKSPACE_CUSTOMERS_MOCK` in `WorkspaceOverviewPage` with real customer search and integrate `/workspace/builder` cleanly as a `"Customize layout"` mode.
- Remove hardcoded `#E7AE59` / `bg-white` / `text-stone-900` across `features/home/*` and `apps/workspace/*`.

### Phase 3 — Daily Operations Trio (Bookings, Maintenance, Communications)
- **Bookings (`/bookings/*`):** Add view switcher (`Bookings List` | `Room Availability & Floor Plan`), interactive KPI filter strip, 1-click inline `Approve` / `Reject` actions, and redesigned `CustomerBookingDetailPage` with Status Stepper + sticky right context rail.
- **Maintenance (`/maintenance/*`):** Clean copy (remove `"(paginated)"`), add aging indicators, priority/status filter tabs (highlighting `Awaiting Customer Confirmation`), and 5-step progress bar on `MaintenanceTicketDetailPage`.
- **Communications (`/communications/*`):** Remove `"Module"` kicker, add conversation search + status/unread filters + collapsible **Customer Context Panel** on `ChatInboxPage`, and add live tenant preview in `AnnouncementListPage`.

### Phase 4 — Portfolio, Customers & Unified Agreements
- **Properties (`/properties/*`):** Add `Projects` | `Hierarchy Tree` | `Locations` tabs, searchable/filterable Hierarchy Tree, sibling switcher in breadcrumbs (`Project → Building → Floor → Unit`), and clean 3-tab `FloorDetailPage` with expandable Floor Plan Editor.
- **Customers (`/tenants/*`):** Rename nav to `Customers & Users`, upgrade list filters & badges, and refactor `CustomerDetailPage` into a clean tabbed Customer 360° workspace.
- **Agreements Hub (`/rental-service`, `/contracts`, `/holding-deposit-agreements`):** Add shared sub-navigation tabs across all 3 routes, unify detail layouts, add `Expiring Soon` highlights, and wire **1-click `Convert to Rental Contract`** from Holding Deposit detail. Clean up `/service-offer` copy & consistency.

### Phase 5 — Billing & Payment Ergonomics (Strict Invoice vs. Tax Invoice)
- Add sub-navigation tabs to `BillingLayout.tsx` (`All Invoices` · `Payment Verification Queue` · `Credit / Debit Notes`).
- Redesign `BillingInvoicesPage` KPI strip & table with semantic tokens, and add the split **Manual Payment Slip Verification Drawer** for `PAYMENT_PENDING` invoices.
- Upgrade `InvoiceFormPage.tsx` (`INVOICE NO:`) and `TaxInvoiceFormPage.tsx` (`TAX INVOICE NO:`) with a sticky step-progress rail, sticky save/issue action bar, and toggleable live preview while strictly preserving separate schemas and validation rules.
- Polish `MemoListPage`, `MemoFormPage`, and `MemoDetailPage` to match the shared `AdminDataTable` & `DetailWorkspaceLayout`.

### Phase 6 — Analytics, Administration & Cleanup Pass
- Restyle `AnalyticsShell` and all 6 analytics pages/charts with semantic tokens (removing all `#E7AE59` hardcodes) and full dark-mode chart legibility.
- Polish `DocumentsPage`, `AdditionalFormTemplatesPage` (clearer copy), `RoleListPage` / `RoleModuleBrowsePage` (permission search & bulk module toggle), `Organizations`, `OrganizationSettings`, and `AdminUserProfilePage` (clean staff vs tenant-field separation).
- Retire remaining duplicated module-local `PageHeader` / `Pagination` / `StatusBadge` copies and run a full hardcoded-color audit across all admin workspaces.

---

## 11. Verification & Quality Gates

Before merging each phase:
- [ ] `yarn typecheck` passes across the entire monorepo with 0 errors
- [ ] `yarn workspace @repo/admin-host build` succeeds cleanly
- [ ] `yarn workspace @repo/customer-app build` succeeds cleanly (zero regressions on client portal)
- [ ] Contrast check (WCAG AA ≥ 4.5:1 text, ≥ 3:1 UI controls) in both **Light** and **Dark** modes
- [ ] Responsive QA across Laptop (`1280px`), Desktop (`1440px+`), and Tablet (`768–1024px`)
- [ ] RBAC & Permission check: every module respects `ModuleId` gating and `@repo/admin-access` `<RequirePermission>` codes (regenerate `BUTTON_MODULE_PERMISSIONS.md` via `node scripts/scan-buttons.mjs` if gated buttons change)
- [ ] Billing terminology audit: Invoices (`invc_tax_invoice`) always display **`Invoice` / `INVOICE NO:`**; Paid Receipts (`invc_receipt`) always display **`Tax Invoice` / `TAX INVOICE NO:`**
- [ ] End-to-end staff smoke test: Command Center → Approve Booking → Verify Manual Payment Slip → Generate Tax Invoice → Create Holding Deposit → Convert to Rental Contract → Triage Maintenance Ticket → Reply in Chat
