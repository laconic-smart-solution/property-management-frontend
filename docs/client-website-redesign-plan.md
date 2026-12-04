# Client Website (`@repo/customer-app`) UI/UX Redesign Plan

> **Branch:** `feat/client-website-redesign` (branched from `dev`)
> **Scope:** Client-facing portal (`apps/customer-app` and client-scoped styling only). **No changes** to `apps/admin-host`, backend code, or core business logic.
> **Status:** Discovery & Redesign Blueprint (Ready for review and phased execution)

---

## 1. Executive Summary & Objectives

The current client-facing website (`apps/customer-app`) is functionally rich—covering space discovery, single/multi-day booking, multi-space checkout, holding deposits, leases, rental contracts, maintenance requests, Payni & bank-transfer invoicing, real-time support chat, announcements, and an AI assistant. However, it grew organically alongside the internal admin back-office and currently feels like a **fragmented utility tool** rather than a **calm, modern, customer-first property & workspace portal**.

### Core Redesign Goals
1. **Effortless Customer Clarity:** Reduce cognitive load by simplifying navigation from 5 nested hover mega-dropdowns down to **5 flat top-level destinations** (desktop) and a **5-tab bottom bar** (mobile).
2. **Conversion-First Space Discovery & Booking:** Let customers search by intent (Book vs. Rent), dates, capacity, and price immediately—with live visual time-slot availability, clear pricing, and zero dead-end steps.
3. **Adaptive Lifecycle Experience:** Smoothly serve three distinct customer journeys—**Visitor/Explorer**, **Flexible Space Booker**, and **Long-Term Tenant**—without cluttering casual users with lease terminology or burying maintenance for active tenants.
4. **Accessible, Distinct Brand Identity:** Introduce a dedicated client-only visual theme (**"Warm Architectural Hospitality"**) with WCAG AA/AAA contrast compliance, full dark-mode parity, and clear separation from `admin-host`.
5. **Fix Incomplete/Broken Client Surfaces:** Resolve stub pages, dead buttons, modal traps, N+1 image loading bottlenecks, and leaked admin/developer placeholder text.
6. **Zero Backend Breakage:** Every Phase 1–3 improvement works cleanly with existing APIs; high-impact backend enhancements are formally specified as non-blocking API requests (Section 9).

---

## 2. Current-State Page-by-Page UX/UI Audit

Based on a full code audit of all routes in `apps/customer-app/src/routes.tsx` and mounted `@repo/auth-ui` views:

### 2.1 Global Shell, Navigation & Theme
| Area | Current Implementation | Identified UX / UI Issues |
|---|---|---|
| **Branding** | `SiteHeader.tsx` & `SiteFooter.tsx` hardcode `"Customer portal"` / `"CP"`. | Generic placeholder brand identity; feels unfinished. |
| **Desktop Navigation** | 5 hover mega-dropdowns (`Dashboard`, `Spaces`, `Service`, `Connect`, `Account`) + 4 icon buttons (`ShoppingBag`, `Bell`, `User`, `Theme`). | Duplicate links (`Leases` appears in 3 menus; `Invoices` in 3 places). Hover delay (`150ms`) is finicky on trackpads/tablets. `ShoppingBag` icon linking to `/bookings/new` looks like an e-commerce cart with no badge or label. |
| **Active State Bug** | `PrimaryNavMenus` uses `orgPathSegment(pathname)` reading path index `[1]`. | On `/dashboard`, index `[1]` is `undefined`, so the active highlight never works. |
| **Mobile Navigation** | Right slide-out drawer only. | No thumb-friendly bottom navigation bar; every view switch requires opening a hamburger menu. |
| **Color Accessibility** | Shared `packages/ui/src/styles/globals.css` uses `--primary: #e7ae59` with `--primary-foreground: #ffffff`. | **WCAG Contrast Failure:** White text on `#E7AE59` has a **2.02:1** contrast ratio (fails AA 4.5:1). Hardcoded `#F7F3F0` backgrounds in `LandingPage`, `AboutPage`, `ContactPage` break dark mode completely. |
| **Auth / Magic Login** | `MagicLoginPage.tsx` uses hardcoded `bg-slate-50` & `bg-emerald-600`. | Completely different visual identity from the rest of the customer portal. |

### 2.2 Public Marketing & Discovery Pages
| Route / Page | Identified UX / UI Issues |
|---|---|
| `/` (`LandingPage`) | **Redirect Loop Bug:** Signed-in users visiting `/` are forced to `/dashboard`, breaking the `"Marketing site"` link in the header account dropdown. Hero lacks a quick Search Widget (location / mode / unit type). Featured showcase shows only 4 hourly cards with no Rent toggle or specs. |
| `/about`, `/contact` | Contain developer/internal copy in production UI (*"Add your production email, phone, or ticketing link here when you go live. This page does not collect messages"*, *"This site is the public front of a broader property-management platform"*). No actual inquiry/lead capture form. |
| `/explore/units` | Filter sidebar uses **Checkboxes** for mutually exclusive radio options (Listing mode, Price presets, Unit types). **No date/time availability or capacity filter.** Price filtering & sorting run only client-side over already-fetched infinite-scroll pages. Fires N+1 requests (`getUnitFirstStoredKeyMap`) to fetch 1 thumbnail per card. |
| `/explore/projects`, `/buildings`, `/floors` | **3 inconsistent page layouts** across `/explore/*` (left sticky sidebar on units, different card sidebar on projects/buildings, top toolbar on floors). Exposes internal admin statuses (`CLOSED`, `MAINTENANCE`, `RESTRICTED`) as customer filter tabs. |
| `/explore/:unitId` (`SpaceDetailPage`) | Sparse content—only Capacity, sqm, hourly rate, Location table, and Floor Plan. Missing unit description, amenities/facilities list, house rules, cancellation policy, and Day Pass packages. **Critical Booking UX Gap:** `SpaceBookStepperPanel` shows static operating hours (`08:00–22:00`) without indicating already-booked time slots; users only discover conflicts after clicking Confirm. Multi-day booking loops sequential API calls (`for (const d of dates)`), risking partial failure. Dual `bookable + rentable` sidebar stacks 4 competing boxes vertically. |

### 2.3 Signed-In Member Pages
| Route / Page | Identified UX / UI Issues |
|---|---|
| `/dashboard` (`DashboardPage`) | **Modal Anti-Pattern:** Clicking KPI cards or Quick Actions opens a cramped `DashboardActionDialog` instead of full pages. Inside the dialog, `HoldList` and `ContractList` items aren't clickable, and `ContractList` omits Rental Contracts completely. `SupportChatBody` resolves chat room using local `session.user.id` instead of SSO `resolveAuthServerUserId(session)`. No open maintenance ticket visibility. |
| `/bookings` (`BookingsPage`) | Search input placeholder says `"Search trips, spaces, or booking reference"` (consumer travel copy "trips"), yet the API only filters by `bookingReference`—searching by space name returns empty results. |
| `/bookings/new` (`MultiBookingPage`) | Uses restaurant/POS jargon (`"Order desk"`, `"Ticket"`, `"Discard ticket"`, `"New ticket"`). Uses raw `<input type="time">` with no availability check before adding. |
| `/bookings/:id` (`BookingDetailPage`) | Opens a massive **580px chat panel by default** on desktop, squeezing reservation details. `"Pay now"` triggers a tiny `Popover` instead of a clear inline payment summary card. `"Request a service"` appears even on cancelled/past bookings. |
| `/bookings/:id/modify` | Uses raw `<input type="time">`—inconsistent with `SpaceBookStepperPanel`'s quick presets and steppers. |
| `/invoices` & `/invoices/:id` | List lacks search, status filter (`Unpaid` / `Overdue` / `Payment Pending` / `Paid`), and account-wide unpaid summary (badge only counts current page). **Detail Page Gap:** `CustomerInvoiceDetailPage` strips out line items, subtotal, VAT breakdown, seller/customer info, and bank account remarks that the backend DTO (`getMineDetailDto`) **already returns**! Customers choosing Manual Bank Transfer cannot see where to transfer funds. Also mixes `"Tax invoice"` label for unpaid invoices (must strictly separate **Invoice** vs **Tax Invoice / Receipt**). |
| `/leases` & details | Splits into confusing `"Rental contracts"` vs `"Other leases"` tabs. Big dashed `"View only"` banner feels bureaucratic. `LeaseDetailPage` and `RentalContractDetailPage` have completely mismatched layouts and chat patterns. |
| Maintenance (`/leases/:id/maintenance/*`) | **Severely buried:** `/maintenance` redirects to `/leases`; users must open a specific lease and scroll to the bottom just to report an issue. `RentalContractDetailPage` has no maintenance entry point at all. `LeaseMaintenanceNewPage` lacks photo attachments, urgency/category selector, and preferred visit time. |
| `/holding-deposits/*` | `UnitHoldingDepositRequestForm` forces customers to manually enter deposit amount & transfer reference upfront without showing bank transfer details. Extension dialog uses unstyled native `<select>` and has no slip upload. |
| `/messages` & `BookingAssistantWidget` | Users with 0 chats cannot initiate a new conversation from `/messages`. Floating AI widget is absent on public/explore pages (where visitors need it most), uses confusing tab labels (`"My Reservation"` / `"New Booking"`), has no starter prompts, and overlaps chat composers on mobile. |
| `/profile/*` | **3 Incomplete / Stub Pages:** (1) `ProfileEditPage`: First name, Last name, Phone use uncontrolled `defaultValue` and `"Save changes"` / `"Change photo"` have **no handlers**; E-sign helper text says *"Staff invoices use the signer's saved e-sign"* (admin copy leak!). (2) `ProfileDocumentsPage`: **100% hardcoded mock items** (`Lease agreement`, `ID copy`, `240 KB`) with dead buttons. (3) `ProfileNotificationSettingsPage`: **100% static checkboxes** with no Save button or API persistence. |

---

## 3. Customer Personas & Jobs-to-be-Done

Redesigning around clear customer intents ensures every screen answers *"What can I do right now?"* in under 3 seconds.

| Persona | Primary Goals | Key Screens | Pain Points Solved by Redesign |
|---|---|---|---|
| **1. Explorer (Guest / Prospect)** | Browse spaces by city, type, budget, and mode (Book vs Rent); inspect photos & floor plans; understand pricing transparently; inquire or sign up. | Landing, Explore Spaces, Floor Plan Viewer, Space Detail, About/Contact, Auth | Instant hero search; unified Book/Rent toggle; clean cards with real specs; live inquiry form; AI help before login; seamless return-to-booking after sign-in. |
| **2. Flexible Booker (Member)** | Book hot desks, meeting rooms, or multi-day/multi-room stays fast; pay smoothly; get receipts for expense claims; reschedule/cancel without friction. | Dashboard, Explore, Space Detail, Multi-Room Planner, My Bookings, Invoices & Receipts | Visual slot availability; 1-click duration/day presets; inline payment card with Payni + visible bank details; downloadable receipts; unified booking search. |
| **3. Long-Term Tenant (Leaseholder)** | Hold a unit, review lease/rental terms & PDFs, pay monthly invoices on time, report & track maintenance repairs, read urgent building alerts, chat with property team. | Dashboard, My Spaces (Contracts + Holds), Maintenance Hub, Billing, Messages, Notifications | Dedicated Maintenance Hub; unified Contracts + Holds view; Dashboard alerts for overdue bills & hold expiry; 1-click chat with context; working profile & document vault. |

---

## 4. Information Architecture & Navigation Redesign

### 4.1 Simplification Principle
Eliminate all 5 hover mega-dropdowns and duplicate menu links. Replace with a **flat, predictable, zero-ambiguity navigation structure**.

### 4.2 Public Navigation (Unauthenticated Visitors)
- **Header (Left → Right):**
  - Brand Mark + Portal Name (configurable, not `"Customer portal"`)
  - `Explore Spaces` (`/explore/units`)
  - `Floor Plans` (`/explore/floors`)
  - `About` (`/about`)
  - `Contact` (`/contact`)
  - Right CTA cluster: `Theme Toggle` | `Sign in` (ghost) | `Get started` (solid high-contrast primary pill)
- **Signed-in Users Visiting Marketing Routes:** Never force-redirect away from `/` when explicitly clicked via `"Explore site"` — instead show a slim top banner or header button `"Go to Dashboard →"`.

### 4.3 Member Navigation (Authenticated App Shell)
- **Desktop Top Bar (Height: 64px, sticky, frosted warm backdrop):**
  - **Left:** Brand Logo → `/dashboard`
  - **Center — 5 Flat Primary Nav Items (with accurate active pill indicators):**
    1. `Home` (`/dashboard`)
    2. `Explore` (`/explore/units`) — *includes quick switcher tabs for Spaces, Floor Plans, and Multi-Room Booking*
    3. `Bookings` (`/bookings`)
    4. `My Spaces` (`/leases`) — *unified hub with sub-tabs: Contracts, Holding Deposits, Maintenance*
    5. `Billing` (`/invoices`) — *shows amber count pill when unpaid invoices > 0*
  - **Right — 3 Utility Controls:**
    1. `Messages` icon button + unread badge → `/messages`
    2. `Notifications` bell popover + unread badge → `/notifications`
    3. `Account` avatar dropdown → `Profile & Settings`, `Documents`, `Theme (Light/Dark/System)`, `Sign out`
- **Mobile Bottom Navigation Bar (`< 768px`, fixed bottom, safe-area inset):**
  - 5 thumb-zone tabs: `Home` | `Explore` | `Bookings` | `Billing` | `More` (opens clean bottom sheet with My Spaces, Maintenance, Messages, Notifications, Profile).
- **Contextual Breadcrumbs:** Show ONLY on Level-2+ detail pages (e.g., `Bookings / BK-1042`, `My Spaces / Unit 402 / Maintenance`) — remove redundant breadcrumb bar on top-level tabs (`Home`, `Bookings`, `Billing`, `Explore`).

### 4.4 Route Consolidation Map (Backward-Compatible)
Keep all existing URLs working so bookmarks, emails, notifications, and magic QR links never break, while making the perceived hierarchy clean:
- `/explore/units` → Primary **Space Marketplace** (with view switcher: `Grid` | `Floor Plan` | `Multi-Book`)
- `/explore/projects`, `/explore/buildings`, `/explore/floors` → Accessible cleanly as **Location Directory / Floor Plan Explorer** tabs within Explore (unified layout!)
- `/bookings/new` → Reframed as **Multi-Space Planner** (accessible from Explore and Bookings header CTA—remove mystery shopping bag icon)
- `/leases` → Reframed as **My Spaces Hub** with sub-navigation tabs: `Contracts` (Rental + Service Agreements unified with filter pills) | `Holding Deposits` (`/holding-deposits`) | `Maintenance` (`/maintenance` — **no longer redirects away!** Shows unified maintenance hub across eligible leases)
- `/invoices` → Reframed as **Billing & Payments** (clear separation between **Invoices** awaiting payment and **Tax Invoices / Receipts** once paid)

---

## 5. Business Flow, User Flow & Screen Flow Architecture

### 5.1 End-to-End Business Lifecycle Flow
```mermaid
flowchart LR
    A[1. Discover\nLanding / Explore / Floor Plan] --> B{Customer Intent}
    B -->|Short-term Hourly / Daily| C[2A. Space Booking\nSingle / Multi-Day / Multi-Room]
    B -->|Long-term Monthly / Virtual Office| D[2B. Holding Deposit\nUnit Hold Agreement]
    C --> E{Needs Approval?}
    E -->|Yes| F[PENDING_APPROVAL\nCan Modify / Cancel]
    E -->|No / Approved| G[Invoice Issued\nINVOICE NO:]
    F -->|Manager Approves| G
    G --> H[Payment\nPayni Online OR Bank Transfer Slip]
    H --> I[CONFIRMED / PAID\nTax Invoice / Receipt\nTAX INVOICE NO:]
    I --> J[Visit & In-Stay Support\nChat / Add-on Service Request]

    D --> K[ACTIVE Hold\nPDF / Countdown / Extension]
    K -->|Lease Signed| L[Active Contract\nRental / Service Agreement]
    L --> M[Ongoing Tenancy\nRecurring Invoices + Maintenance + Announcements]
    M --> N[Maintenance Ticket\nReport -> Proposed Charge Confirm -> Invoice -> Receipt]
```

### 5.2 Core User Flow 1 — Space Discovery to Booking & Payment
```mermaid
flowchart TD
    S1[Landing Page\nHero Quick Search: Mode + City + Type] --> S2[Explore Marketplace\nUnified Filter Rail + Mode Pill: Book / Rent]
    S2 --> S3[Space Detail Page\nGallery + Specs + Amenities + Floor Plan + Sticky Booking Card]
    S3 --> S4{Single Space or Multiple?}
    S4 -->|Single Space| S5[Booking Card Step 1\nDate / Multi-Day Presets + Visual Time Slots]
    S4 -->|Multiple Spaces| S6[Multi-Space Planner\nDate/Time + Tap Spaces + Summary Rail]
    S5 --> S7{Signed In?}
    S6 --> S7
    S7 -->|No| S8[Auth Split Screen\nLogin / Sign Up / OTP\nPreserves Selected Dates & Slots in URL/Session]
    S8 --> S9[Step 2: Review & Price Breakdown\nBefore VAT + VAT + Total + Cancellation/2hr Policy]
    S7 -->|Yes| S9
    S9 --> S10[Submit Booking]
    S10 --> S11{Booking Status}
    S11 -->|PENDING_APPROVAL| S12[Confirmation Screen\nStatus Tracker + Copy Ref + Modify/Cancel Available]
    S11 -->|APPROVED / Invoice Ready| S13[Direct Pay CTA\nPayni Hosted OR Bank Transfer + Slip Upload]
    S13 --> S14[Payment Success\nBooking CONFIRMED + Tax Invoice / Receipt PDF]
```

### 5.3 Core User Flow 2 — Long-Term Tenancy, Holding Deposit & Maintenance
```mermaid
flowchart TD
    R1[Explore Rent Mode] --> R2[Space Detail\nMonthly Rate / Virtual Office Slots / Lease Terms]
    R2 --> R3{Action}
    R3 -->|Ask Questions| R4[Start Property Chat\nPre-tagged with Unit Name]
    R3 -->|Lock Unit| R5[Guided Holding Deposit Stepper\n1. Dates & Auto-Calculated Deposit\n2. Bank Instructions & Payment Proof\n3. Contact Info & Confirm]
    R5 --> R6[Holding Deposit Detail\nCountdown Banner + PDF + Extend Hold]
    R6 --> R7[Active Lease / Rental Contract\nMy Spaces Hub]
    R7 --> R8[Report Maintenance\nTop-Level Maintenance Hub -> Select Space -> Category/Fee Share -> Title + Details + Photos]
    R8 --> R9[Ticket Detail Timeline\nOpen -> In Progress -> Proposed Charge Confirm]
    R9 --> R10[Invoice Issued -> Pay -> Maintenance Receipt]
```

### 5.4 Screen-to-Screen Navigation Map
```mermaid
flowchart TB
    PUB[Public Marketing\n/ · /about · /contact · /terms · /privacy] --> EXPLORE[Explore Hub\n/explore/units · /explore/floors · /explore/:unitId]
    AUTH[Auth & Magic QR\n/login · /signup · /verify-otp · /magic-login] --> HOME[Home Dashboard\n/dashboard]
    EXPLORE <--> HOME
    HOME --> BOOKINGS[Bookings\n/bookings · /bookings/new · /bookings/:id · /modify · /receipt]
    HOME --> SPACES[My Spaces Hub\n/leases · /leases/:id · /leases/rental/:id\n/holding-deposits · /holding-deposits/:id\n/maintenance · /leases/:id/maintenance/*]
    HOME --> BILLING[Billing & Payments\n/invoices · /invoices/:id · /payni-return]
    HOME --> CONNECT[Connect\n/messages · /messages/:id · /notifications]
    HOME --> ACCOUNT[Account\n/profile · /profile/edit · /profile/documents · /profile/notifications]
```

---

## 6. Visual Design System & Theme Specification

### 6.1 Aesthetic Direction: **"Warm Architectural Hospitality"**
Shift away from the low-contrast gold-on-white admin look toward a calm, tactile, high-craft aesthetic inspired by boutique hospitality and modern architectural workspaces—**scoped exclusively to `apps/customer-app/src/index.css`** so `admin-host` remains untouched.

### 6.2 Color Palette & Accessibility Tokens

#### Light Mode (Default)
| Token | Hex | Usage | Contrast Check |
|---|---|---|---|
| `--background` | `#FAF9F6` | Warm alabaster page canvas | Base surface |
| `--card` | `#FFFFFF` | Elevated cards, booking panels, modals | Crisp lift on `#FAF9F6` |
| `--muted` | `#F2EFE9` | Warm stone tinted secondary surfaces, pills | Subtle separation |
| `--foreground` | `#161B19` | Primary headings & body text | **16.8:1** on `#FAF9F6` (AAA) |
| `--muted-foreground` | `#5C6560` | Captions, metadata, helper copy | **5.9:1** on `#FFFFFF` (AA+) |
| `--primary` | `#134E4A` | **Deep Architectural Forest Teal** — primary buttons, active states, links | **9.4:1** with `#FFFFFF` text (AAA!) |
| `--primary-hover` | `#0F3E3B` | Hover state for primary CTAs | **11.5:1** with `#FFFFFF` |
| `--primary-foreground` | `#FFFFFF` | Text/icons on primary buttons | AAA compliant |
| `--accent-warm` | `#C6882B` | **Refined Warm Ochre/Brass** — subtle badges, ratings, premium accents (NEVER white text on ochre; use dark ink `#1C1917` or tinted soft bg `#FDF5E6` with `#8A5A12` text) | **5.8:1** (`#8A5A12` on `#FDF5E6`) |
| `--border` | `#E6E1D8` | Warm hairline dividers & card outlines | Subtle, non-harsh |
| `--destructive` | `#C53030` | Cancel, overdue, errors | **5.6:1** with `#FFFFFF` |
| `--status-available` | `#15803D` / bg `#ECFDF3` | Available spaces, Paid, Confirmed | High-contrast pill |
| `--status-pending` | `#B45309` / bg `#FFFBEB` | Pending approval, Awaiting payment, Expiring soon | High-contrast pill |

#### Dark Mode (`.dark` inside `customer-app`)
| Token | Hex | Usage |
|---|---|---|
| `--background` | `#0F1413` | Deep warm charcoal-pine canvas |
| `--card` | `#171F1D` | Elevated card surfaces |
| `--muted` | `#212C29` | Tinted surfaces & pills |
| `--foreground` | `#F3F2EE` | Warm off-white primary text |
| `--muted-foreground` | `#9CA8A3` | Secondary text |
| `--primary` | `#2DD4BF` (or `#34B3A0` with `#081C1A` dark text) | Luminous teal primary with dark ink (**9.1:1 contrast**) |
| `--accent-warm` | `#E7AE59` | Warm brass accent on dark surfaces |
| `--border` | `#2A3734` | Crisp dark hairline borders |

> **Rule:** Zero hardcoded hex colors (`#E7AE59`, `#F7F3F0`, `bg-white`, `bg-slate-50`) in component JSX. Every surface and button must consume semantic CSS tokens so Light/Dark mode switching is 100% seamless across every page (including Marketing and `MagicLoginPage`).

### 6.3 Typography, Spacing & Elevation
- **Font Family:**
  - UI & Body: `"Plus Jakarta Sans"` (already loaded in `globals.css`)
  - Optional Display Accent (Hero / Editorial Marketing Headlines): `"Fraunces"` or `"Instrument Serif"` paired with `Plus Jakarta Sans` for hospitality warmth, OR clean tight-tracked `Plus Jakarta Sans` (`tracking-[-0.025em]`) for crisp modern simplicity.
  - Numeric Data: Enforce `tabular-nums` on every price (`฿`), duration, invoice amount, and date/time column.
- **Radius Scale:** Cards `rounded-2xl` (16px), Inputs & Buttons `rounded-xl` (12px), Badges/Pills `rounded-full`.
- **Elevation:** Minimal shadow by default (`shadow-[0_1px_2px_rgba(22,27,25,0.04)]`), elevated soft shadow on hover/sticky panels (`shadow-[0_10px_30px_-10px_rgba(22,27,25,0.10)]`).
- **Spacing Rhythm:** Generous section breathing room (`py-16`/`py-20` on marketing, `space-y-6` on app pages), max content container `max-w-7xl` for dashboards/catalogs and `max-w-4xl` for reading/detail forms.

---

## 7. Page-by-Page Redesign Blueprints

### 7.1 Landing Page (`/`)
- **Hero Section:** Full-bleed architectural workspace photography with refined gradient scrim, crisp value proposition headline, AND an **Embedded Quick-Search Pill Bar** right in the hero:
  - Toggle: `Book (Hourly / Daily)` | `Rent (Monthly / Virtual Office)`
  - Dropdowns: `City / Location` + `Space Type`
  - Primary CTA: `Find Spaces →` (navigates directly to `/explore/units` with pre-applied URL query params!)
- **Category Strip:** Visual horizontal tiles (`Hot Desks`, `Meeting Rooms`, `Private Offices`, `Event Spaces`, `Virtual Office`) with starting prices & instant filtered deep-links.
- **Featured Spaces Showcase:** Add `Book` / `Rent` tab toggle right above the 4-card grid; show photo, location, capacity, area, and clean rate (`฿.../hr` or `฿.../mo`).
- **How It Works (3-Step Member Strip):** `1. Discover & Pick Your Slot` → `2. Book or Hold Online` → `3. Manage Invoices, Leases & Support in One Place`.
- **Member Benefits Grid:** Clean 2×2 or 3-column architectural cards replacing the plain list.
- **Final CTA Band:** Dark-teal architectural band (works identically in Light & Dark modes) with `Explore Spaces` and `Create Free Account`.

### 7.2 Explore Spaces & Floor Plans (`/explore/*`)
- **Unified Discovery Header & Mode Switcher:**
  - Prominent segmented switch: `Book by Hour / Day` vs `Rent Monthly`
  - View mode switcher right in the header: `List View` | `Interactive Floor Plans` | `Book Multiple Spaces`
  - Search input + quick filter chips (`City`, `Building`, `Space Type`, `Capacity`, `Price Range`, `Sort`) — desktop collapsible left filter rail with proper **radio indicators** for single-select groups (replacing misleading checkboxes!) and mobile filter sheet with active filter count badge (`Filters (3)`).
- **Redesigned Space Cards:**
  - 16:10 crisp photo carousel/thumbnail with clean skeleton loading (no layout jump).
  - Top-left subtle availability pill (`Available`, `Limited`) and top-right unit type badge (normalized labels, fixing API typos cleanly).
  - Clear metadata row: `Building · Floor · City`, `Capacity`, `Area (sqm)`, plus `Virtual office slots` when in Rent mode.
  - Bottom pricing bar: prominent tabular price (`฿350 / hr` or `฿18,000 / mo`, plus Day Pass badge if available) + crisp hover arrow.
  - **Hide internal admin-only statuses** (`CLOSED` / `MAINTENANCE`) from customer filter tabs on Projects/Buildings/Floors directories, and unify all directory pages under the same clean layout.
- **Interactive Floor Plan Viewer (`/explore/floors/:floorId`):**
  - Full-bleed canvas experience with floating floor switcher pill, building facilities drawer/strip, legend (`Available`, `Limited`, `Booked`), and slide-over unit quick-preview sheet so customers can inspect & start booking without losing map context.

### 7.3 Space Detail & Booking Experience (`/explore/:unitId`)
- **Photo Gallery Hero:** Bento-style 1 large + 4 thumbnail grid (clickable full-screen lightbox) with photo count pill.
- **Left Content Column (Decision Info):**
  - Clean title header: Status badge, Type tag, Space Name, full location breadcrumb (`Project · Building · Floor · City`), and Share Link button.
  - **Key Specs Strip:** 4 clean cards — `Capacity`, `Area (sqm)`, `Hours (e.g. 08:00–22:00)`, `Min Booking` (plus `Day Pass` rate if configured).
  - **About & Amenities Section:** Building facilities / unit features / Virtual Office slot meter (when applicable).
  - **Interactive Floor Plan Preview** (showing exact location of this unit on its floor).
  - **Policies & Good to Know:** Clear bullet summary of approval requirement (`Instant Confirmation` vs `Manager Approval Required`), 2-hour payment window after approval, and cancellation/modification window.
- **Right Sticky Action Card (Unified `Book` / `Rent` Tabs when both apply!):**
  - Instead of stacking 4 separate cards vertically, use a **single cohesive tabbed sticky card**:
    - Tab 1: **Book Space** (`SpaceBookStepperPanel` redesigned)
      - Step 1: Date / Multi-day range selector with quick presets (`1d`, `2d`, `3d`, `5d`) + **Visual Time Slot Grid / Timeline** (showing green available slots vs gray booked slots once availability API is available; until then, clean quick-preset chips + visual start/end dropdowns instead of cramped `-`/`+` buttons).
      - Live price summary bar always visible (`฿X × N days · incl. 7% VAT`).
      - **Guest Preservation:** If not signed in, save draft date/time selection in URL params / `sessionStorage` so after Sign In, the user lands directly on **Step 2: Review** without re-picking dates!
      - Step 2: Crystal-clear Review (Date, Time, Duration, Before VAT, 7% VAT, Total, Approval notice).
      - Step 3: Confirmation Card with copyable reference, status badge, AND **immediate `"Pay Now"` button** if auto-approved/invoice ready, or `"View Booking Details"`.
    - Tab 2: **Rent / Hold Unit** (for rentable spaces)
      - Shows Monthly/Yearly rent rate clearly + `"Request Holding Deposit"` CTA (launching a **3-step guided wizard** instead of a dense 12-field form!) + `"Chat with Property Team"` secondary CTA (deep-links directly to `/messages?org={orgId}` with unit context!).
    - Footer link inside card: `"Need multiple rooms? Open Multi-Space Planner →"`

### 7.4 Multi-Space Planner (`/bookings/new`)
- Replace POS terminology (`"Order desk"`, `"Ticket"`, `"Discard ticket"`) with customer-friendly language: **"Multi-Space Booking"** and **"Booking Summary"**.
- Top sticky bar: Date range picker (with Calendar popover, not raw browser date input) + Default Time Range presets (`Morning 09:00–13:00`, `Afternoon 13:00–17:00`, `Business 09:00–18:00`, `Custom`).
- Left grid: Filterable space cards with clear selected checkmark border and instant per-day price badge.
- Right sticky summary drawer (bottom bar on mobile): Grouped by date, editable time slots with step validation, live VAT breakdown, and single `"Confirm N Bookings"` CTA with clear partial-error recovery UI.

### 7.5 Personalized Member Home (`/dashboard`)
- **Action-First Design (Eliminate the Modal Trap!):**
  - Clicking KPI cards or Quick Actions navigates cleanly to the real dedicated pages (with relevant filter pre-applied, e.g., `/invoices?status=unpaid`, `/bookings?tab=upcoming`), NOT dead-end read-only dialogs!
- **Top Personalized Greeting Header:**
  - Greeting + Date + Primary CTA `"Book a Space"` + Secondary CTA `"Report Maintenance"` (shown conditionally for tenants with active leases!).
- **Urgent Action Strip (Conditional, Top Priority):**
  - Overdue / Unpaid Invoice banner with direct `"Pay Now"` & `"View Invoice"` actions.
  - Expiring Holding Deposit warning (`"Hold expires in 2 days — Extend Hold"`).
  - Urgent Building Announcement alert.
- **4 Clean Summary Metric Cards:**
  1. `Upcoming Visits` → `/bookings?tab=upcoming`
  2. `Amount Due` (Unpaid Invoices total + count) → `/invoices?status=unpaid`
  3. `Active Spaces & Holds` (Active Contracts + Holds) → `/leases`
  4. `Open Requests` (Maintenance tickets — or `Visits This Month` for non-lease bookers!) → `/maintenance` or `/bookings`
- **2-Column Main Content:**
  - **Left (60%):**
    - `Next Upcoming Visit` Hero Card (with unit photo, date/time countdown, location, quick `View Details` / `Pay Now` / `Chat` buttons) + compact list of remaining upcoming visits.
    - `Active Contracts & Holds` unified cards (showing BOTH Rental Contracts and Service Agreements with direct links!).
  - **Right (40%):**
    - `Unpaid Invoices` compact action widget (with inline `Pay Now` + `Upload Slip`).
    - `Building Announcements & Activity` feed with unread dot & category tags.

### 7.6 My Bookings & Booking Detail (`/bookings`, `/bookings/:id`, `/bookings/:id/modify`)
- **Bookings List (`/bookings`):**
  - Clean filterable header: Search by reference **or** space name (client-side fallback filter over loaded rows until backend search expands!) + Status tabs (`Upcoming`, `Action Needed` [Pending Approval / Unpaid], `Past`, `Cancelled`).
  - Rich horizontal booking cards: Unit thumbnail, Space name + Building/Floor, Date & Time window pill, Status badge, Price, and **inline primary CTA** (`Pay Now` if `APPROVED`, `View Receipt` if `CONFIRMED` & paid, `Modify` if `PENDING_APPROVAL`).
- **Booking Detail (`/bookings/:id`):**
  - **Fix layout priority:** Make Booking Details + Payment Card the full primary hero; **collapse Property Chat by default** into a sleek floating `"Chat with Property Team"` slide-over drawer (or toggleable side panel) so it never crushes the reservation details!
  - **Visual Status Stepper:** `Submitted` → `Approved` → `Paid & Confirmed` → `Completed`.
  - **Inline Billing Card (No More Tiny Popover!):** Place the full Invoice / Payment summary prominently in the right column with amount, Invoice No., Payni `"Pay Now"`, `"Upload Bank Transfer Slip"` (showing bank transfer details!), and `"View Tax Invoice / Receipt"` once paid.
  - **Contextual Actions:** Show `"Request a Service"` ONLY for active/upcoming bookings (`APPROVED` / `CONFIRMED`), and show `"Modify"` / `"Cancel"` clearly with policy explanation when allowed.
- **Modify Booking (`/bookings/:id/modify`):**
  - Match the exact same modern Date Calendar + Quick Time Presets + Time Stepper UI as `SpaceDetailPage` for visual and interaction consistency.

### 7.7 Billing, Invoices & Receipts (`/invoices`, `/invoices/:id`, `/bookings/:id/receipt`)
> **Strict Compliance with Billing Domain Mapping Rules:**
> - **Unpaid / Issued Billing (`invc_tax_invoice`)** → Label as **`Invoice`**, document header **`INVOICE NO:`**, field label **`Invoice number`**.
> - **Paid Frozen Receipt (`invc_receipt`)** → Label as **`Tax Invoice`** (or **`Tax Invoice / Receipt`**), document header **`TAX INVOICE NO:`**, field label **`Tax invoice number`**.

- **Billing List (`/invoices`):**
  - Top Summary Strip: `Total Unpaid (THB)` | `Overdue` | `Pending Verification` (bank slips under review) | `Paid`.
  - Filter Controls: Category tabs (`All`, `Bookings`, `Rentals`, `Services`, `Maintenance`) + Status filter pills (`All`, `Unpaid`, `Pending Review`, `Paid`) + Search box.
  - Clear row design: Category icon + Invoice title + Date + Invoice No. + Status badge + Bold tabular amount + Direct action (`Pay Now`, `Upload Slip`, or `View Tax Invoice / Receipt`).
- **Invoice Detail (`/invoices/:invoiceId`):**
  - **Massive Instant UX Upgrade Using Existing Backend Data (`getMineDetailDto`):**
    - Render the **full itemized Invoice breakdown** already returned by the API:
      - Document Header (`INVOICE NO:` when unpaid; `TAX INVOICE NO:` when paid) + Issue Date + Status Badge
      - Seller & Bill-To Party details
      - Itemized Line Items table (Description, Qty, Unit Price, Amount)
      - Financial Totals (`Subtotal`, `Discount`, `Before VAT`, `VAT 7%`, `Grand Total`)
      - Maintenance Cost Split box (when applicable: Total Job Cost vs Landlord Share vs Customer Share)
      - **Bank Account & Payment Instructions Box** (`remarks.bankAccountDetails`, `remarks.paymentInstructionTh`) right next to `"Upload Transfer Slip"` so manual payers never have to guess bank account numbers!
    - **Resilient Payni Checkout UX:** Detect popup blocker gracefully and provide a fallback `"Open Payment Page in New Tab"` button + live `"Checking payment status…"` banner with manual `"I've completed payment — Check Status"` trigger.

### 7.8 My Spaces: Contracts, Holding Deposits & Maintenance Hub (`/leases`, `/holding-deposits`, `/maintenance`)
- **Unified "My Spaces" Hub (`/leases`):**
  - Top sub-nav tabs: `Active Contracts` | `Holding Deposits` | `Maintenance Requests`.
  - Under `Active Contracts`: Show **all contracts together** with filter pills (`All`, `Unit Rentals`, `Service Agreements`) instead of confusing `"Other leases"` wording. Each card displays: Unit/Service Title, Building/Floor, Contract Period with progress bar, Monthly/Cycle Rate, Status pill, and quick buttons (`View Details`, `Maintenance`, `Chat`).
  - Remove the heavy dashed `"View only"` warning banner; replace with a subtle, polite inline badge + `"Need changes? Message property manager"` link.
- **Consistent Detail Pages (`LeaseDetailPage` & `RentalContractDetailPage`):**
  - Align both pages to share one clean, modular 2-column architectural layout: Hero Summary Header (Status, Period, Rent, Download PDF, Chat) + Key Terms Card + Bundled Services / Payment Milestones + Maintenance Shortcut Card.
- **Dedicated Maintenance Hub (`/maintenance` + `/leases/:id/maintenance/*`):**
  - Stop redirecting `/maintenance` to `/leases`! Make `/maintenance` a first-class page listing all of the customer's maintenance tickets across all eligible contracts, with status filter pills (`All`, `Open`, `In Progress`, `Action Needed [Confirm Charge]`, `Resolved`) and a primary `"+ New Request"` button (if user has 1 eligible lease, pre-select it; if multiple, let them choose the space in Step 1!).
  - **Redesigned Maintenance Form:** Step/Card sections for `1. Space & Fee Category` (visual radio cards clearly explaining % cost share), `2. Issue Details` (Title, Description, Photo Upload once API ready), `3. Submit`.
  - **Redesigned Ticket Detail:** Prominent Amber Action Card when `status === "AWAITING_CUSTOMER_CONFIRMATION"` (showing Total Job Cost vs Your Share clearly before confirming), Visual Stepper Timeline (`Submitted` → `Reviewing` → `In Progress` → `Charge Confirmed` → `Resolved`), and inline Invoice/Receipt card.
- **Holding Deposits (`/holding-deposits`, `/holding-deposits/:id`):**
  - Visual Countdown Banner (e.g., progress bar of hold days remaining).
  - Guided 3-step `UnitHoldingDepositRequestForm` modal/drawer + improved `Extend Hold` dialog with styled Radix `<Select>`, fee guidance, and transfer slip upload.

### 7.9 Messages, AI Assistant & Notifications
- **Messages (`/messages`):**
  - Modern split-view inbox with unread count badges, search conversations, and **"Start New Conversation"** button (lets customer pick any property/organization from their bookings, leases, or catalog!).
  - Show a subtle **Context Bar** at the top of the thread (`"Chatting with: [Property Name]"` + `"Request a Service"` button) and ensure mobile back-navigation is seamless.
- **AI Assistant (`BookingAssistantWidget`):**
  - Make available on **both Public/Explore pages** (for property/space Q&A) and **App pages** (for booking & account help).
  - Rename confusing tabs `"My Reservation"` / `"New Booking"` → `"My Bookings & Billing"` and `"Spaces & Pricing"`.
  - Add **clickable starter prompt chips** (e.g., *"Find a meeting room for 6 people"*, *"How do I pay my invoice?"*, *"What is the cancellation policy?"*).
  - Hide or reposition smartly on `/messages` mobile view so it never overlaps the chat send button.
- **Notifications (`/notifications` & `NotificationPopover`):**
  - Add category icons (Booking, Payment, Maintenance, Announcement), unread filter toggle (`All` / `Unread`), hoverable `"Mark all read"` button, and direct action links.

### 7.10 Account, Profile, Marketing & Auth Polish
- **Profile Hub (`/profile`):**
  - Clean tabbed Settings layout (`Personal Info` | `Security & Sign-in` | `E-Signature` | `Documents` | `Notifications`) instead of scattering 4 separate stub routes + redundant Quick Access grid!
  - Fix `ProfileEditPage` copy (remove leaked *"Staff invoices use the signer's saved e-sign"* text → replace with customer-appropriate e-signature description).
  - Wire controlled form state with clear read-only / editable indicators based on available APIs (and full save once `PUT /api/v1/me/profile` is ready).
  - Replace hardcoded dummy `ProfileDocumentsPage` with a clean real-data view (showing downloadable Agreement PDFs from active leases/holding deposits immediately, plus uploaded user documents once backend API is ready!).
  - Replace non-functional `ProfileNotificationSettingsPage` with clean UI backed by `GET/PUT /api/v1/me/notification-preferences` (or clear `"Coming soon / Managed via account"` state until endpoint ships — never fake checkboxes that pretend to save!).
- **About & Contact (`/about`, `/contact`):**
  - Replace all developer placeholder copy with polished customer-facing brand storytelling, FAQs, interactive Contact/Inquiry form (or clear operator contact cards), and full dark-mode support.
- **Magic Login (`/magic-login`) & Auth (`@repo/auth-ui`):**
  - Restyle `MagicLoginPage` using the unified Warm Architectural Hospitality design tokens (removing hardcoded `slate`/`emerald` classes).

---

## 8. Billing Terminology & Domain Mapping Compliance

Per repository domain rules, every redesigned screen and component in `apps/customer-app` will strictly enforce:

| Concept | Backend Source | Customer UI Label | Document Preview Header | Field Label |
|---|---|---|---|---|
| **Invoice** (Unpaid / Issued / Pending Payment) | `invc_tax_invoice` / `lily-tax-invoice-api` | **Invoice** | **`INVOICE NO:`** | `Invoice number` |
| **Tax Invoice / Receipt** (Paid Snapshot) | `invc_receipt` / `lily-receipt-api` | **Tax Invoice** (or **Tax Invoice / Receipt**) | **`TAX INVOICE NO:`** | `Tax invoice number` |

- Unpaid/issued items on `/invoices`, `/invoices/:id`, `/bookings/:id`, and `/dashboard` will display **"Invoice"** and **`INVOICE NO:`**.
- Paid receipt views (`/bookings/:id/receipt`, `/leases/:id/maintenance/:ticketId/receipt`, and paid document previews) will display **`TAX INVOICE NO:`**.

---

## 9. Backend API & Data Enhancement Requests

> **Constraint:** Backend code and business logic will **not** be modified directly by this frontend redesign branch. All Phase 1–3 UI/UX work is designed to function cleanly on current APIs. Below is the prioritized request list for the backend team to unlock the highest-impact UX gains.

### Priority P0 — High-Impact UX Blockers
| # | Requested Endpoint / Enhancement | Current Limitation | UX Impact Unlocked |
|---|---|---|---|
| **API-1** | **Unit Real-Time Availability Slots**<br>`GET /api/v1/bookings/unit/{unitId}/availability?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`<br>Returns per-date `bookedSlots: string[]`, `blockedSlots: string[]`, `availableSlots: string[]`. | `SpaceBookStepperPanel` & `MultiBookingPage` only know static operating hours (`08:00–22:00`), causing blind booking failures on taken slots. | Visual interactive slot grid showing exact free vs. booked hours before the user clicks Confirm. |
| **API-2** | **Enriched Space Catalog Search & Thumbnails**<br>Enhance `POST /api/prty/v1/units/pageable` (or add `POST /api/prty/v1/public/spaces/search`) to return `primaryImageKey`, `description`, `amenities[]`, `dayPassPackages[]`, `organizationId` and accept server-side filters: `minPrice`, `maxPrice`, `minCapacity`, `availableDate`, `startTime`, `endTime`, `sortBy`. | Currently fires **N+1 API calls** to fetch 1 thumbnail per unit card; price filtering runs client-side only over loaded pages; cannot filter by capacity or date/time. | 5x faster Explore page load, accurate pagination with price/capacity/date filters, rich space detail pages. |
| **API-3** | **Update Customer Profile**<br>`PUT /api/v1/me/profile` accepting `{ firstName, lastName, phone, avatarUrl }`. | `ProfileEditPage` has name/phone inputs and `"Save changes"` button with no backing endpoint. | Customers can actually update their name, phone, and profile photo. |
| **API-4** | **Customer Notification Preferences**<br>`GET /api/v1/me/notification-preferences` & `PUT /api/v1/me/notification-preferences` (`bookingUpdates`, `paymentReminders`, `maintenanceUpdates`, `announcements` × `inApp` / `email`). | `ProfileNotificationSettingsPage` is currently a static non-persisting table. | Real opt-in/opt-out notification controls. |
| **API-5** | **Customer Documents Vault**<br>`GET /api/v1/me/documents`, `POST /api/v1/me/documents`, `DELETE /api/v1/me/documents/{id}` (ID copies, company registration, signed contracts). | `ProfileDocumentsPage` currently renders 2 hardcoded dummy PDFs. | Real self-service document vault for KYC & contracts. |
| **API-6** | **Maintenance Photo Attachments & Unified Ticket List**<br>Add `attachments: string[]` (stored file keys) + optional `priority` (`LOW`/`NORMAL`/`URGENT`) to `POST /api/v1/maintenance/tickets`; enrich `GET /api/v1/maintenance/tickets/mine` with `leaseTitle`, `unitName`, `buildingName`, `attachments[]`. | Tenants cannot attach photos of leaks/damage when reporting maintenance; ticket list lacks unit/building context. | Faster triage with photo proof + clean top-level Maintenance Hub. |

### Priority P1 — Performance & Workflow Excellence
| # | Requested Endpoint / Enhancement | Current Limitation | UX Impact Unlocked |
|---|---|---|---|
| **API-7** | **Atomic Batch Booking**<br>`POST /api/v1/bookings/batch` accepting an array of `{ unitId, date, slots, needApproval }` and returning `{ groupReference, bookings[], combinedInvoiceId? }`. | Multi-day & Multi-Space bookings fire sequential single-booking POSTs in a `for` loop, causing partial failures if day 3 conflicts. | All-or-nothing reliable multi-day/multi-room checkout with optional single combined payment. |
| **API-8** | **Invoices Server-Side Status Filter, Search & Totals**<br>Enhance `POST /api/v1/billing/tax-invoices/mine/pageable` to accept `filter: { status?, entityType?, search? }` and return `meta.summary: { unpaidCount, unpaidTotalThb, overdueCount, paymentPendingCount }`. | Unpaid badge only counts current page (`pageSize=20`); no status filter or search on Billing page. | Accurate account-wide balance banner, instant Unpaid/Paid filtering, search by invoice number. |
| **API-9** | **Enriched Booking List Search & Inline Metadata**<br>Enhance `POST /api/v1/bookings/my/pageable` so `search` matches `unitName`, `buildingName`, AND `bookingReference`; include `unitThumbnailKey`, `buildingName`, `floorLabel`, `invoiceId`, `invoiceStatus` per row. | Search only matches exact booking reference; list cards trigger N+1 thumbnail & invoice lookups. | Instant search by space name + inline `"Pay Now"` button directly on booking list cards. |
| **API-10** | **Holding Deposit Bank Details & Slip Upload**<br>Expose `bankAccountDetails` & `extensionFeeAmount` defaults on unit/agreement detail; accept `slipImageUrl` on create & extend endpoints. | Customers must guess bank info & manually type extension fees with no slip image upload. | Clear, trustworthy bank transfer flow for holding deposits & extensions. |
| **API-11** | **Aggregated Customer Dashboard Summary**<br>`GET /api/v1/customer/dashboard-summary` returning counts & top urgent items in 1 request. | Dashboard currently fires 7+ parallel API queries on mount. | Sub-second Home screen render & lower backend load. |

### Priority P2 — Growth & Operator White-Labeling
| # | Requested Endpoint / Enhancement | Current Limitation | UX Impact Unlocked |
|---|---|---|---|
| **API-12** | **Public Portal Branding Config**<br>`GET /api/v1/public/portal-config` returning `brandName`, `logoUrl`, `supportEmail`, `supportPhone`, `officeAddress`, `operatingHours`. | `"Customer portal"` / `"CP"` and placeholder support text are hardcoded. | Instant white-label readiness for production operators. |
| **API-13** | **Public Contact / Rental Inquiry Form**<br>`POST /api/v1/public/inquiries` (`name`, `email`, `phone`, `unitId?`, `message`, `inquiryType`). | `/contact` explicitly says *"This page does not collect messages"*. | Captures real leads from unauthenticated visitors browsing spaces. |
| **API-14** | **Public AI Assistant Access**<br>Allow property Q&A assistant endpoint (`assistant: "property"`) without requiring customer JWT. | AI widget only mounts inside signed-in `AppLayout`. | Helps prospective visitors find the right room & increases signup conversion. |

---

## 10. Phased Implementation Roadmap

Each phase is shippable, independently verifiable via `yarn workspace @repo/customer-app typecheck` and `yarn workspace @repo/customer-app build`, and keeps `admin-host` 100% untouched.

### Phase 1 — Design Foundation, Theme & Navigation Shell  ✅ Done
- Define client-scoped **"Warm Architectural Hospitality"** CSS variables (Light + Dark) in `apps/customer-app/src/index.css`.
- Remove all hardcoded hex colors (`#E7AE59`, `#F7F3F0`, `#8B6520`, `bg-slate-50`) across `apps/customer-app`.
- Rebuild `SiteHeader`, `SiteFooter`, `AppLayout`, `MarketingLayout`:
  - Flat 5-item desktop nav (fixing broken active highlight bug & removing duplicate dropdowns/mystery shopping bag).
  - Persistent 5-tab mobile bottom navigation bar.
  - Contextual breadcrumbs (detail pages only).
  - Fix signed-in `/` redirect loop.
- Restyle `MagicLoginPage` to match the new client theme.

### Phase 2 — Public Marketing, Space Discovery & Booking Experience  ✅ Done (front-end only)
> Not done — needs new API: time-slot availability grid, "Pay now" at booking confirmation, photo carousel on unit cards, floor-plan slide-over preview.
- Redesign `LandingPage` with Hero Quick-Search bar, Category Strip, Book/Rent Featured Showcase, and clean dark-mode-safe sections.
- Rewrite & redesign `AboutPage` and `ContactPage` (removing all developer placeholder text).
- Unify `/explore/*` (`ExploreAllUnitsPage`, `Projects`, `Buildings`, `Floors`, `FloorPlanViewerPage`) under one cohesive marketplace architecture with proper radio/checkbox controls, cleaner cards, and hidden internal admin statuses.
- Redesign `SpaceDetailPage`, `SpaceBookStepperPanel` (preserving guest state across login), `MultiBookingPage` (removing POS jargon), and `ModifyBookingPage`.

### Phase 3 — Member Home, Bookings & Billing Experience  ✅ Done (front-end)
> Done: Dashboard modal removed (KPIs/quick actions link to real pages), "Next visit" hero, Dashboard support chat replaced with `/messages` (fixes org-less room bug), Bookings tabs URL-synced, `BookingsListCard` redesign (token colours, Today/Tomorrow chip, inline "Pay now" for approved bookings), BookingDetail inline billing + status stepper + collapsible chat, invoice detail itemized document (INVOICE NO / TAX INVOICE NO, VAT, bank/remarks), invoice list redesign (amount-due summary, unpaid/paid filter, category icons, overdue accent), shared `usePayniInvoicePayment` hook + popup-blocked fallback on list, dashboard and detail pages.
- Redesign `DashboardPage`: Remove the `DashboardActionDialog` modal anti-pattern, surface urgent unpaid bills / expiring holds / active contracts (both Rental & Service Agreements) / next visit hero card, and fix the support chat room ID bug.
- Redesign `BookingsPage` (richer cards, better search/tabs) and `BookingDetailPage` (collapsible chat drawer instead of 580px always-open panel, inline Billing Card instead of tiny popover, status stepper).
- Redesign `CustomerInvoiceListPage` and `CustomerInvoiceDetailPage`:
  - Unlock full itemized invoice details, VAT breakdown, and bank transfer instructions already present in `getMineDetailDto`!
  - Strictly enforce **`Invoice` (`INVOICE NO:`)** vs **`Tax Invoice` (`TAX INVOICE NO:`)** labels.
  - Add popup-blocker-safe Payni checkout recovery UI.

### Phase 4 — My Spaces Hub (Contracts, Holding Deposits, Maintenance) ✅ Done
- ✅ Unified **My Spaces** hub at `/leases` with URL-synced tabs (`?tab=contracts|holds|maintenance`) and live count badges (`features/spaces/`). `/holding-deposits` (list) and `/maintenance` now redirect into the matching hub tab; detail routes are unchanged. Account menu, dashboard, profile, breadcrumbs and the mobile "More" sheet deep-link into the tabs.
- ✅ Contracts tab merges rental contracts and service agreements into one list with All / Rentals / Service agreements filter chips.
- ✅ Maintenance tab lists requests across all leases (All / Open / Resolved filter, "action needed" banner) and a "New request" action that goes straight to the form, or asks which space when several are eligible.
- ✅ `LeaseDetailPage` and `RentalContractDetailPage` share one layout (`leases/components/contract-detail-ui.tsx`: back link, header, section cards, detail rows).
- ✅ `HoldingDepositDetailPage`: calendar date picker with +7/+14/+30 day quick picks, "adds N days" summary, payment fields only when a fee is entered, timeline-style extension history. (The 3-step `UnitHoldingDepositRequestForm` was completed earlier.)
- ✅ Maintenance list/new/detail redesigned: shared request row, 4-step progress bar, quick-topic chips, "What happens next" aside, submit pending/error handling, semantic token colours for every status badge (contract, rental, holding-deposit and maintenance badges no longer use hardcoded palette colours).
- ⏭ Skipped (needs new API): maintenance photo upload.

### Phase 5 — Connect, Account Polish & API Integration ✅ Done (client side)
- ✅ **Account hub** (`/profile?tab=info|security|esign|documents|notifications`, `features/account/`): replaces `ProfilePage`, `ProfileEditPage`, `ProfileDocumentsPage` and `ProfileNotificationSettingsPage`; old `/profile/edit|documents|notifications` URLs redirect to the matching tab.
  - Personal info is **read-only** (no fake "Save"/"Change photo") with a "Message support to update" action until a profile-update API exists.
  - E-signature copy is customer-appropriate (leaked staff-invoice text removed).
  - Documents lists **real** agreement PDFs (rental contracts, service agreements, active holding deposits).
  - Notifications tab states plainly that preferences aren't configurable yet instead of showing checkboxes that don't save.
- ✅ **Notifications**: category icons (Booking / Payment / Maintenance / Announcement), All/Unread toggle, whole-row links, tinted unread rows, "Mark all read" in the bell popover, token colours for announcement badges.
- ✅ **Messages**: conversation search, unread total, "New" picker listing property teams from the customer's contracts that have no chat yet, friendlier empty/no-match states.
- ✅ **AI assistant**: tabs renamed to "My Bookings & Billing" / "Spaces & Pricing", clickable starter prompts, error reply instead of silence, auto-scroll, viewport-safe height, hidden on the mobile chat view, now also shown on Explore/marketing pages **for signed-in users**.
- ⏭ Needs backend (still open): guest access to the assistant (endpoint requires auth), organisation directory for "start chat with any property", `PUT /me/profile`, `GET/PUT /me/notification-preferences`, uploaded-document storage, maintenance photo upload, real-time slot availability.

---

## 11. Verification & Quality Gates

Before merging `feat/client-website-redesign`:
- [ ] `yarn workspace @repo/customer-app typecheck` passes with 0 errors
- [ ] `yarn workspace @repo/customer-app build` succeeds cleanly
- [ ] `yarn workspace @repo/admin-host typecheck` passes (confirming zero regressions on admin side)
- [ ] Visual & responsive QA across Mobile (`375px`), Tablet (`768px`), and Desktop (`1440px`) in both **Light** and **Dark** modes
- [ ] Contrast check (WCAG AA ≥ 4.5:1 for normal text, ≥ 3:1 for large text/UI controls) across all buttons and status pills
- [ ] Billing terminology audit (`INVOICE NO:` for unpaid invoices vs `TAX INVOICE NO:` for paid receipts)
- [ ] End-to-end smoke test of all core flows: Guest Explore → Login Return → Book Space → Pay Invoice → View Receipt → Holding Deposit → View Lease → Create Maintenance → Chat → Notifications
