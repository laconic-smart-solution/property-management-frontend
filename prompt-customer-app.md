# Prompt: Customer app — AI-Enabled Smart SaaS Property Management Platform

## Overview

This is the **customer/tenant-facing app** for a co-working and flexible workspace platform. Customers use this app to browse available spaces, book units, make payments, submit maintenance requests, and communicate with property managers.

The app is **mobile-first** in design but works on all screen sizes. The tone should feel modern, warm, and inviting — like a premium co-working brand app, not a corporate admin tool.

**No API integration yet** — use realistic dummy data for all screens. Use placeholder images where visuals are needed (gray rounded rectangles with a subtle icon or label like "Space photo" in the center).

**Design system reference:**

```
Primary (Gold):     #E7AE59 (main), #D49A42 (hover), #B07D2E (deep), #FDF6EB (subtle bg), #8B6520 (text on gold bg)
Neutral (Stone):    #1C1917 (dark), #292524 (card dark), #FAFAF9 (page bg), #78716C (secondary text), #E7E5E4 (border)
Success (Teal):     #0D9488 (main), #115E59 (text), #F0FDFA (bg)
Warning (Orange):   #F97316 (main), #9A3412 (text), #FFF7ED (bg)
Error (Red):        #DC2626 (main), #991B1B (text), #FEF2F2 (bg)
Info (Indigo):      #6366F1 (main), #3730A3 (text), #EEF2FF (bg)
```

---

## App shell & navigation

### Bottom tab bar (mobile)

The primary navigation is a bottom tab bar with 5 tabs:

| Tab       | Icon suggestion | Route         |
| --------- | --------------- | ------------- |
| Explore   | Search          | /explore      |
| Bookings  | CalendarCheck   | /bookings     |
| Home      | Home            | / (default)   |
| Messages  | MessageCircle   | /messages     |
| Profile   | User            | /profile      |

**Active tab:** Gold icon (#E7AE59) + gold text. Inactive: Stone 400 (#A8A29E).

The **Home** tab sits in the center and should feel like the primary entry point. Consider making it slightly elevated or using a filled icon vs outline for the active state.

### Top bar

- Left: greeting text ("Good morning, Sarah") or page title depending on the screen
- Right: notification bell icon with unread badge count (red dot with number)

On scroll, the top bar should condense — greeting collapses, just the page title remains with a subtle backdrop blur.

### Desktop / tablet

On larger screens, switch the bottom tab bar to a **left sidebar** navigation with the same items. The layout becomes sidebar + content area, similar to modern web apps.

---

## Module 1 — Home (Dashboard)

**Route:** `/`

This is the first screen customers see after login. It answers: "What's happening today and what do I need to do?"

### Sections (top to bottom)

**1. Greeting card**

A warm greeting with the user's first name and today's date. If the user has an active booking today, show a highlight card:

```
┌─────────────────────────────────────────────┐
│  Good morning, Sarah                        │
│  Tuesday, 8 April 2026                      │
│                                             │
│  ┌─ Today's booking ─────────────────────┐  │
│  │ 🕐 9:00 AM — 5:00 PM                 │  │
│  │ Meeting Room Alpha · Floor 3          │  │
│  │ Siam Square Hub                       │  │
│  │                          [Check in →] │  │
│  └───────────────────────────────────────┘  │
└─────────────────────────────────────────────┘
```

The today's booking card uses a gold accent left border or subtle gold gradient background. If no booking today, show a CTA: "No booking today — Find a space →".

**2. Quick actions**

A row of 4 circular icon buttons for fast access:

| Action           | Icon         | Navigates to        |
| ---------------- | ------------ | ------------------- |
| Book a space     | Plus         | /explore            |
| My bookings      | Calendar     | /bookings           |
| Report issue     | Wrench       | /maintenance/new    |
| Payments         | CreditCard   | /billing            |

Each is a circle (56px) with a subtle stone-100 background, icon inside, label below. On tap, the circle gets a brief gold ring animation.

**3. Upcoming bookings**

Horizontal scrollable list of upcoming booking cards (next 7 days). Each card shows:

- Date (day name + date number)
- Time range
- Unit name + type badge
- Building / project name
- Status badge (confirmed / pending approval)

If no upcoming bookings: empty state with illustration placeholder + "You have no upcoming bookings" + "Explore spaces" button.

**4. Recent announcements**

Vertical list of the latest 2-3 announcements from property management. Each item shows:

- Title
- Preview text (1-2 lines, truncated)
- Date posted
- "Read more" link

Tap to expand or navigate to full announcement.

**5. Quick stats (optional)**

Small cards showing:
- Total bookings this month
- Active lease status (if applicable)
- Outstanding balance (if any — in warning color if overdue)

---

## Module 2 — Explore (Browse & book spaces)

**Route:** `/explore`

This is where customers discover and book available workspace units.

### Screen 2.1 — Explore landing

**Search bar** at the top — prominent, rounded, with a search icon. Placeholder: "Search spaces, buildings..."

**Filter chips** below search — horizontally scrollable:

| Filter     | Options                                                            |
| ---------- | ------------------------------------------------------------------ |
| Type       | All, Hot Desk, Dedicated Desk, Meeting Room, Private Office, Event Space, Phone Booth |
| Date       | Date picker                                                        |
| Time       | Time range picker                                                  |
| Capacity   | 1, 2-4, 5-10, 10+                                                |
| Location   | By project/building                                                |

Active filters show as filled gold chips. Inactive are outline stone chips.

**Results**

Default view: **card grid** (2 columns on mobile, 3 on tablet, 4 on desktop).

Each space card:

```
┌───────────────────────────┐
│ ┌───────────────────────┐ │
│ │                       │ │
│ │   [Image placeholder] │ │
│ │       240 × 160       │ │
│ │                       │ │
│ └───────────────────────┘ │
│ Meeting Room Alpha        │
│ Siam Square Hub · Floor 3 │
│                           │
│ ┌──────┐ 👥 8  📐 24 sqm │
│ │Meeting│                 │
│ └──────┘                  │
│                           │
│ ● Available     [Book →]  │
└───────────────────────────┘
```

Card elements:
- **Image placeholder**: rounded rectangle, aspect ratio ~3:2, with gray background and centered "Space photo" text
- **Unit name**: bold, primary text
- **Location**: secondary text (project name + floor)
- **Type badge**: colored pill matching unit type colors from admin side
- **Capacity icon** + number
- **Area**: sqm display
- **Availability indicator**: green dot + "Available" or orange dot + "Limited" or red dot + "Unavailable"
- **Book button**: small gold button, right-aligned at bottom

**Optional: Map view toggle**

A toggle button in the top-right to switch between grid view and map view. Map view shows building locations as pins on a map. Tapping a pin shows a bottom sheet with that building's available units. (For now, the map can be a placeholder image labeled "Map view — coming soon").

### Screen 2.2 — Space detail

**Route:** `/explore/:unitId`

Tapping a space card navigates here. This is the full detail page before booking.

**Image gallery**
- Top section: large image placeholder (full width, ~200px height)
- Below: row of 3-4 small thumbnail placeholders (horizontally scrollable)

**Unit info section**

```
Meeting Room Alpha
Siam Square Hub · Building A · Floor 3

┌──────────┐  ┌──────────┐  ┌──────────┐
│ 👥 8     │  │ 📐 24sqm │  │ Meeting  │
│ Capacity │  │ Area     │  │ Type     │
└──────────┘  └──────────┘  └──────────┘
```

Three small info cards in a row showing capacity, area, and type.

**Amenities / features**

A section listing what this space includes. Use icon + label pairs in a 2-column grid:

- Wi-Fi
- Whiteboard
- TV / Screen
- Power outlets
- Air conditioning
- Printer access

(These are placeholder amenities — the actual list would come from the API later.)

**Floor plan preview**

If available, show a mini version of the floor plan with this unit highlighted. For now, use a placeholder: gray rectangle labeled "Floor plan preview".

**Availability calendar**

A week-view or day-view showing available time slots for this unit. Each slot is a tappable block:

- Green: available → tap to select
- Gold: selected by user
- Gray: already booked

**Booking form (inline or bottom sheet)**

Once the user selects a time slot:

```
┌─────────────────────────────────────┐
│ Book this space                      │
│                                      │
│ Date       [Tue, 8 Apr 2026]        │
│ Time       [9:00 AM — 12:00 PM]     │
│ Duration   3 hours                   │
│                                      │
│ Notes      [___________________]     │
│            (optional)                │
│                                      │
│ ─────────────────────────────────── │
│ Subtotal              ฿ 1,500       │
│ Service fee           ฿ 150         │
│ Total                 ฿ 1,650       │
│                                      │
│ [██████ Confirm booking ██████]      │
└─────────────────────────────────────┘
```

After confirming:
- Show a success state with a checkmark animation
- "Booking confirmed" message with booking reference number
- "View booking" and "Back to explore" buttons

If the unit has `need_approval = true`, show "Booking submitted — pending approval" instead of confirmed.

### Screen 2.3 — Booking confirmation

**Route:** `/bookings/:bookingId/confirmation`

A full-page confirmation screen shown immediately after a successful booking:

- Large checkmark icon (gold color, animated)
- "Booking confirmed!" heading
- Booking summary card: date, time, space name, location, total price, reference number
- Two buttons: "View my bookings" (primary) and "Book another" (outline)

---

## Module 3 — Bookings

**Route:** `/bookings`

All booking management lives here.

### Screen 3.1 — Bookings list

**Tabs at top:**

| Tab       | Content                                    |
| --------- | ------------------------------------------ |
| Upcoming  | Future bookings, sorted by date ascending  |
| Past      | Completed bookings, sorted by date desc    |
| Cancelled | Cancelled bookings                         |

**Each booking card:**

```
┌─────────────────────────────────────────────┐
│  Tue, 8 Apr 2026 · 9:00 AM — 12:00 PM      │
│  Meeting Room Alpha                          │
│  Siam Square Hub · Floor 3                   │
│                                              │
│  ┌──────────┐               ฿ 1,650         │
│  │Confirmed │               [Details →]      │
│  └──────────┘                                │
└─────────────────────────────────────────────┘
```

Status badges:
- **Confirmed**: teal bg, teal text
- **Pending approval**: orange bg, orange text
- **Completed**: stone bg, stone text
- **Cancelled**: red bg, red text

### Screen 3.2 — Booking detail

**Route:** `/bookings/:bookingId`

Full booking detail screen:

**Header section**
- Status badge (large, prominent)
- Booking reference number

**Space info card**
- Image placeholder (small, left-aligned)
- Unit name, type badge
- Building, floor, project
- Capacity, area

**Schedule section**
- Date with day name
- Time range
- Duration

**Pricing section**
- Itemized breakdown: subtotal, fees, total
- Payment status: paid / unpaid

**Actions section (for upcoming bookings only)**
- "Modify booking" button (outline) — navigates to modify flow
- "Cancel booking" button (red outline) — shows confirmation dialog

**Cancel confirmation dialog:**

```
┌──────────────────────────────────────┐
│  Cancel booking?                      │
│                                       │
│  This will cancel your reservation    │
│  for Meeting Room Alpha on            │
│  Tue, 8 Apr 2026.                     │
│                                       │
│  Cancellation policy: Full refund     │
│  if cancelled 24h before start time.  │
│                                       │
│  [Keep booking]  [Cancel booking]     │
└──────────────────────────────────────┘
```

### Screen 3.3 — Modify booking

**Route:** `/bookings/:bookingId/modify`

Same layout as the booking form in the space detail page, but pre-filled with existing booking data. User can change date/time. Shows price difference if any.

**Booking calendar view (optional)**

An alternate view accessible via a calendar icon in the bookings tab header. Shows bookings plotted on a weekly or monthly calendar grid.

---

## Module 4 — Billing & payments

**Route:** `/billing`

### Screen 4.1 — Billing overview

**Summary cards at top:**

```
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│ Outstanding  │  │ Paid (month)│  │ Next due    │
│ ฿ 3,300     │  │ ฿ 12,450   │  │ 15 Apr      │
└─────────────┘  └─────────────┘  └─────────────┘
```

Outstanding card uses warning orange if overdue.

**Tabs:**

| Tab        | Content                           |
| ---------- | --------------------------------- |
| Unpaid     | Invoices with outstanding balance |
| Paid       | Settled invoices                  |
| All        | Everything                        |

**Invoice list item:**

```
┌─────────────────────────────────────────────┐
│  INV-2026-0042        Due: 15 Apr 2026      │
│  Monthly desk rental — March 2026           │
│                                              │
│  ฿ 8,500              ┌─────────┐           │
│                        │  Unpaid │           │
│                        └─────────┘           │
│                              [Pay now →]     │
└─────────────────────────────────────────────┘
```

Status badges:
- **Paid**: teal
- **Unpaid**: orange
- **Overdue**: red
- **Processing**: indigo

### Screen 4.2 — Invoice detail

**Route:** `/billing/:invoiceId`

- Invoice number, issue date, due date
- Billing period
- Line items table (description, quantity, unit price, amount)
- Subtotal, tax, total
- Payment status
- "Pay now" button (if unpaid) — full width, gold
- "Download receipt" button (if paid) — outline

### Screen 4.3 — Payment flow

**Route:** `/billing/:invoiceId/pay`

A clean payment form:

**Order summary** at top — invoice number, amount

**Payment method selection:**
- Saved cards (if any) — show last 4 digits + card brand icon
- "Add new card" option
- Other methods: bank transfer, QR payment (placeholder)

**Card form (if adding new):**
- Card number
- Expiry
- CVC
- Save card toggle

**Pay button** — large, gold, shows amount: "Pay ฿ 8,500"

**After payment:**
- Success screen with checkmark animation
- Receipt number
- "View receipt" and "Back to billing" buttons

### Screen 4.4 — Payment history

**Route:** `/billing/history`

A chronological list of all transactions:

- Date
- Description
- Amount (positive for payments, shown in teal)
- Payment method used
- Receipt download link

---

## Module 5 — Maintenance & service requests

**Route:** `/maintenance`

### Screen 5.1 — Request list

**Tabs:**

| Tab        | Content                        |
| ---------- | ------------------------------ |
| Active     | Open requests in progress      |
| Completed  | Resolved requests              |
| All        | Everything                     |

**Request card:**

```
┌─────────────────────────────────────────────┐
│  #MR-0023              Submitted 2 days ago │
│  Air conditioning not working               │
│  Hot Desk Zone · Floor 3                    │
│                                              │
│  ┌─────────────┐                             │
│  │ In progress │                             │
│  └─────────────┘                             │
│  Technician assigned: Somchai K.             │
└─────────────────────────────────────────────┘
```

Status badges:
- **Submitted**: stone
- **In progress**: indigo
- **Completed**: teal
- **Cancelled**: red

### Screen 5.2 — Submit new request

**Route:** `/maintenance/new`

A step-by-step form:

**Step 1 — Location**
- Select project (dropdown)
- Select building (dropdown, filtered by project)
- Select floor (dropdown, filtered by building)
- Select unit / common area (dropdown, filtered by floor)

**Step 2 — Issue details**
- Category quick-select chips: Electrical, Plumbing, HVAC, Furniture, Cleaning, IT/Network, Other
- Title (text input)
- Description (textarea)
- Photo upload area: drag-and-drop zone or tap to upload. Shows "Attach photos" with a camera icon. Placeholder thumbnails for uploaded images (max 5).

**Step 3 — Review & submit**
- Summary of selections
- "Submit request" button (gold)

After submission:
- Success screen with request number
- Estimated response time (e.g., "We typically respond within 4 hours")
- "View request" and "Submit another" buttons

### Screen 5.3 — Request detail

**Route:** `/maintenance/:requestId`

- Request number, status badge, submitted date
- Location info (project, building, floor, unit)
- Category
- Description
- Attached photos (placeholder image thumbnails in a grid)

**Timeline / activity log:**

A vertical timeline showing status changes:

```
● Completed — 8 Apr 2026, 3:45 PM
│  Issue resolved. Thermostat replaced.
│
● Technician assigned — 7 Apr 2026, 10:00 AM
│  Somchai K. assigned to this request.
│
● Submitted — 6 Apr 2026, 2:30 PM
   Air conditioning not working in hot desk zone.
```

Each entry shows: status, date/time, and a note. Most recent at the top.

**Feedback section (for completed requests):**

If the request is completed and not yet rated:

```
┌──────────────────────────────────────┐
│  How was the service?                │
│                                      │
│  ★ ★ ★ ★ ☆                          │
│                                      │
│  [___________________________]       │
│  Add a comment (optional)            │
│                                      │
│  [Submit feedback]                   │
└──────────────────────────────────────┘
```

---

## Module 6 — Messages

**Route:** `/messages`

### Screen 6.1 — Conversation list

A standard messaging inbox:

```
┌─────────────────────────────────────────────┐
│  ┌──┐  Siam Square Hub — Management        │
│  │SQ│  Re: Parking access question          │
│  └──┘  Sure, I'll send you the details...   │
│        2 hours ago                    ● (1)  │
├─────────────────────────────────────────────┤
│  ┌──┐  Silom Creative Space — Front Desk    │
│  │SC│  Your package has arrived              │
│  └──┘  Hi Sarah, you have a package at...   │
│        Yesterday                             │
└─────────────────────────────────────────────┘
```

Each conversation shows:
- Avatar (initials circle with property brand color)
- Property / sender name
- Last message preview (1 line, truncated)
- Time
- Unread badge (gold dot with count) if unread

### Screen 6.2 — Chat thread

**Route:** `/messages/:conversationId`

Standard chat interface:

- **Header**: property name, "Property Manager" subtitle, back arrow
- **Message bubbles**:
  - Sent by user: gold background (#FDF6EB), right-aligned
  - Received: stone-100 background, left-aligned
  - Each bubble shows message text, time below
- **Input bar at bottom**: text input + send button (gold) + attach file icon

Messages support:
- Text
- Image attachments (placeholder thumbnails)
- System messages ("Booking confirmed for Meeting Room Alpha" — centered, small, stone text, no bubble)

---

## Module 7 — Notifications

**Route:** `/notifications` (accessible via bell icon in top bar)

A full-page notification center:

**Notification item:**

```
┌─────────────────────────────────────────────┐
│  ● Booking confirmed                        │
│  Your booking for Meeting Room Alpha on      │
│  8 Apr has been confirmed.                   │
│  2 hours ago                                 │
├─────────────────────────────────────────────┤
│  Payment reminder                            │
│  Invoice INV-2026-0042 (฿ 8,500) is due      │
│  on 15 Apr.                                  │
│  Yesterday                    [Pay now →]    │
├─────────────────────────────────────────────┤
│  Maintenance update                          │
│  Your request #MR-0023 has been assigned     │
│  to a technician.                            │
│  2 days ago                                  │
└─────────────────────────────────────────────┘
```

- Unread notifications have a gold dot (●) and slightly bolder title
- Read notifications have no dot, lighter styling
- "Mark all as read" link at the top
- Some notifications have inline action buttons (e.g., "Pay now", "View booking")
- Tap a notification to navigate to the relevant screen

**Notification types (for dummy data):**
- Booking confirmed / modified / cancelled
- Payment reminder / payment received
- Maintenance status update
- New message received
- Building announcement
- Lease reminder (expiring soon)

---

## Module 8 — Profile & account

**Route:** `/profile`

### Screen 8.1 — Profile overview

```
┌─────────────────────────────────────────────┐
│         ┌──────┐                             │
│         │  SK  │  ← initials avatar          │
│         └──────┘     (or placeholder photo)  │
│       Sarah Kim                              │
│       sarah.kim@email.com                    │
│       Member since Jan 2025                  │
├─────────────────────────────────────────────┤
│  ┌─ My space ─────────────────────────────┐ │
│  │ Dedicated Desk B2-04                   │ │
│  │ Siam Square Hub · Floor 2              │ │
│  │ Lease: 1 Jan — 31 Dec 2026            │ │
│  │                          [View lease]  │ │
│  └────────────────────────────────────────┘ │
├─────────────────────────────────────────────┤
│  > Edit profile                              │
│  > My documents                              │
│  > Payment methods                           │
│  > Notification settings                     │
│  > Language                                  │
│  > Help & support                            │
│  > Terms & conditions                        │
│  > Privacy policy                            │
│                                              │
│  [Log out]                                   │
└─────────────────────────────────────────────┘
```

Menu items are a vertical list with right chevron icons. Each navigates to its own sub-screen.

### Screen 8.2 — Edit profile

**Route:** `/profile/edit`

- Profile photo: large circle placeholder with "Change photo" overlay
- First name, Last name (text inputs)
- Email (disabled, shown as read-only)
- Phone number
- Company name (optional)
- "Save changes" button (gold)

### Screen 8.3 — My documents

**Route:** `/profile/documents`

List of uploaded/received documents:

- Document name
- Type badge (Contract, ID, Invoice, Other)
- Upload date
- File size
- Download / preview action

"Upload document" button at top.

### Screen 8.4 — Payment methods

**Route:** `/profile/payment-methods`

List of saved payment methods:

- Card brand icon placeholder + last 4 digits
- Expiry date
- Default badge (if set as default)
- Delete action (with confirmation)

"Add payment method" button at top → opens card form.

### Screen 8.5 — Notification settings

**Route:** `/profile/notifications`

Toggle switches for each notification category:

| Category               | Push | Email |
| ---------------------- | ---- | ----- |
| Booking updates        | ✓    | ✓     |
| Payment reminders      | ✓    | ✓     |
| Maintenance updates    | ✓    | ✗     |
| Messages               | ✓    | ✗     |
| Announcements          | ✓    | ✗     |
| Marketing / promotions | ✗    | ✗     |

Two columns of toggles: Push notifications and Email.

### Screen 8.6 — Lease detail

**Route:** `/profile/lease`

If the user has an active lease:

- Lease status badge (Active / Expiring soon / Expired)
- Start and end dates
- Unit assigned
- Monthly rate
- Terms summary
- Attached lease document (downloadable)
- Renewal CTA if expiring soon: "Contact manager about renewal" button

---

## Module 9 — Auth (Login / register)

### Screen 9.1 — Login

**Route:** `/login`

Clean centered card layout:

- App logo placeholder at top
- App name below logo
- "Welcome back" heading
- Email input
- Password input (with show/hide toggle)
- "Forgot password?" link (right-aligned)
- "Log in" button (full width, gold)
- Divider: "or"
- Social login buttons (Google, Apple) — outline style, placeholder
- "Don't have an account? Sign up" link at bottom

### Screen 9.2 — Register

**Route:** `/register`

- App logo placeholder
- "Create your account" heading
- First name + Last name (side by side)
- Email
- Phone number
- Password (with strength indicator)
- Confirm password
- Terms checkbox: "I agree to Terms & Conditions and Privacy Policy"
- "Create account" button (gold)
- "Already have an account? Log in" link

### Screen 9.3 — Forgot password

**Route:** `/forgot-password`

- "Reset your password" heading
- Email input
- "Send reset link" button (gold)
- Success state: "Check your email" message with mail icon

---

## Dummy data requirements

Create realistic dummy data for:

**Users (1 logged-in user):**
- Sarah Kim, sarah.kim@email.com, member since Jan 2025
- Has a dedicated desk lease at Siam Square Hub
- Has 3 upcoming bookings, 8 past bookings
- 2 unpaid invoices, 5 paid invoices
- 1 active maintenance request, 2 completed
- 3 message threads
- 10+ notifications

**Spaces (for explore):**
- At least 15-20 available units across 2-3 projects
- Mix of all unit types (hot desk, dedicated desk, meeting room, private office, event space, phone booth)
- Various capacities, areas, and statuses
- Each with a pricing structure (hourly or daily rate)

**Projects / buildings:**
- 3 projects: Siam Square Hub, Silom Creative Space, Ari Workspace Tower
- 2 buildings per project
- Multiple floors with units

---

## UI / UX principles for customer app

**Warmth over corporate.** This app should feel welcoming and human. Use the gold color generously for CTAs and highlights. Rounded corners (12-16px for cards), generous padding, and soft shadows.

**Speed of booking.** The path from "I need a space" to "booked" should be as short as possible. Ideally: Explore → tap space → pick time → confirm. Three taps max.

**Status visibility.** Users should always know the state of their bookings, payments, and requests at a glance through clear badges and colors.

**Empty states matter.** Every list that could be empty (bookings, invoices, requests, messages) needs a designed empty state — not a blank screen. Use a placeholder illustration area (gray rounded rect with contextual icon) + helpful message + CTA button.

**Loading states.** Use skeleton screens (pulsing gray rectangles matching the content layout) for loading, not spinners.

**Progressive disclosure.** Show summaries first, details on tap. Don't overwhelm with information. Cards show the minimum needed info, detail pages reveal everything.

**Consistency.** Every list screen follows the same pattern: tabs + filter + list. Every detail screen follows: header info + sections + actions. Once a user learns one module, the others feel familiar.

**Touch targets.** All tappable elements are at least 44px tall. Buttons have generous padding. Cards are fully tappable, not just the small "Details" text.

---

## Screens summary

| #  | Screen                   | Route                           | Module      |
| -- | ------------------------ | ------------------------------- | ----------- |
| 1  | Home / dashboard         | /                               | Home        |
| 2  | Explore spaces           | /explore                        | Explore     |
| 3  | Space detail             | /explore/:unitId                | Explore     |
| 4  | Booking confirmation     | /bookings/:id/confirmation      | Explore     |
| 5  | Bookings list            | /bookings                       | Bookings    |
| 6  | Booking detail           | /bookings/:id                   | Bookings    |
| 7  | Modify booking           | /bookings/:id/modify            | Bookings    |
| 8  | Billing overview         | /billing                        | Billing     |
| 9  | Invoice detail           | /billing/:invoiceId             | Billing     |
| 10 | Payment flow             | /billing/:invoiceId/pay         | Billing     |
| 11 | Payment history          | /billing/history                | Billing     |
| 12 | Maintenance list         | /maintenance                    | Maintenance |
| 13 | Submit request           | /maintenance/new                | Maintenance |
| 14 | Request detail           | /maintenance/:id                | Maintenance |
| 15 | Messages list            | /messages                       | Messages    |
| 16 | Chat thread              | /messages/:conversationId       | Messages    |
| 17 | Notifications            | /notifications                  | Notifications |
| 18 | Profile overview         | /profile                        | Profile     |
| 19 | Edit profile             | /profile/edit                   | Profile     |
| 20 | My documents             | /profile/documents              | Profile     |
| 21 | Payment methods          | /profile/payment-methods        | Profile     |
| 22 | Notification settings    | /profile/notifications          | Profile     |
| 23 | Lease detail             | /profile/lease                  | Profile     |
| 24 | Login                    | /login                          | Auth        |
| 25 | Register                 | /register                       | Auth        |
| 26 | Forgot password          | /forgot-password                | Auth        |
