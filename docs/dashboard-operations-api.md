# Dashboard API — Tabs & Operations

Scope of this document: the **dashboard tab list** endpoint, and the **Operations** dashboard's cards + charts endpoints. Inventory and People (the other two dashboard tabs) are referenced only where the tab-list response needs their preview data — their full card/chart endpoints are a separate spec.

Frontend source of truth for everything below: `apps/dashboard/src/shared/`. Every shape in this doc mirrors `dashboard-api.types.ts` exactly; nothing here should require a frontend type change to consume.

## 1. Conventions

**Base URL.** `${LILY_API_ORIGIN}/api/v1/dashboard` (see `apps/dashboard/src/shared/api/dashboard-client.ts`). All endpoints in this doc are relative to that base.

**Auth.** Standard Bearer token (`Authorization: Bearer <token>`), same 401-refresh flow as every other Lily-backed module. No dashboard-specific auth.

**Org scoping.** Every request carries `X-Organization-Id` (attached automatically by the shared axios interceptor). All data must be scoped to that organization — this is a multi-tenant app; there is no cross-org aggregation from the frontend's side.

**Response envelope.** Every endpoint returns the standard Lily envelope:

```ts
type ApiResponse<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
};
```

The frontend treats `success: false` or `data: null` as a failure and surfaces `message` (falling back to a generic string) in an error state with a retry button. `code` is passed through but not currently branched on — do not rely on the frontend inspecting it.

**Dates.** `from` / `to` are `yyyy-mm-dd`, inclusive on both ends, in the caller's local calendar date (not UTC-shifted). The frontend never sends a timezone; treat both bounds as whole days.

**Permission model — read this before the rest.** `DashboardPermission.code` (e.g. `dashboard.booking_total`) is **not** an RBAC permission code — it's a dashboard-local key the frontend uses purely to group and route clicks (`sectionIdForPermissionCode` in `dashboard-sections.ts` parses the segment before the first `_` to decide which section/icon/color a card belongs to). The frontend never filters these client-side; it renders whatever array comes back. **All permission filtering happens server-side**, by omitting an entry entirely if the caller lacks the real underlying RBAC permission for that domain:

| Dashboard code prefix  | Domain               | Required RBAC permission (gate on this)    |
| ---------------------- | -------------------- | ------------------------------------------ |
| `dashboard.booking_*`  | Booking              | `bookings.customer-booking.list`           |
| `dashboard.rental_*`   | Rental               | `rental-service.rental-contract.list`      |
| `dashboard.contract_*` | Contract & Agreement | `contract-agreement.service-contract.list` |
| `dashboard.service_*`  | Service Offers       | `service-offer.service-offer.list`         |
| `dashboard.invoice_*`  | Invoice & Billing    | `billing.invoice.list`                     |

If a caller lacks a domain's list permission, drop **every** card and chart entry whose code starts with that prefix from both `/cards` and `/charts` responses — don't send zeroed/greyed entries. The Operations page already renders an empty state when it receives nothing.

---

## 2. `GET /dashboard/tabs`

Lists the dashboard tabs the caller may see, each with a small permission-gated metric preview. Backs the tab strip at the top of `/dashboard` (`DashboardTabs.tsx`), which today hardcodes tab metadata client-side and pulls preview numbers out of each tab's _full_ cards response — this endpoint replaces both: the frontend stops hardcoding tabs, and stops fetching three full card sets just to show nine numbers.

### Response

```ts
type DashboardTab = {
  id: "operations" | "inventory" | "people";
  label: string;
  description: string;
  previewMetrics: { code: string; name: string; count: number }[];
};
```

```json
{
  "success": true,
  "data": [
    {
      "id": "operations",
      "label": "Operations",
      "description": "Bookings, contracts, billing",
      "previewMetrics": [
        {
          "code": "dashboard.booking_total",
          "name": "Total bookings",
          "count": 128
        },
        {
          "code": "dashboard.rental_total",
          "name": "Total rental contracts",
          "count": 64
        },
        {
          "code": "dashboard.invoice_total",
          "name": "Total invoices",
          "count": 210
        }
      ]
    },
    {
      "id": "inventory",
      "label": "Inventory",
      "description": "Projects, units, occupancy",
      "previewMetrics": [
        { "code": "dashboard.unit_total", "name": "Total units", "count": 420 },
        { "code": "dashboard.unit_occupied", "name": "Occupied", "count": 350 },
        { "code": "dashboard.unit_vacant", "name": "Vacant", "count": 55 }
      ]
    },
    {
      "id": "people",
      "label": "People",
      "description": "Customers, tenants, staff",
      "previewMetrics": [
        {
          "code": "dashboard.customer_total",
          "name": "Total customers",
          "count": 240
        },
        {
          "code": "dashboard.tenant_total",
          "name": "Total tenants",
          "count": 210
        },
        { "code": "dashboard.staff_total", "name": "Total staff", "count": 42 }
      ]
    }
  ]
}
```

Rules:

- **Omit a tab entirely** if the caller has none of that tab's underlying permissions (mirrors the module-registry pattern used for sidebar nav elsewhere in admin-host — a tab the user can't act on shouldn't render at all, not render disabled).
- Within a visible tab, **omit individual `previewMetrics` entries** the caller lacks permission for (same per-domain gating table as §1). A tab can be visible with fewer than 3 preview metrics if the caller only has partial access — the frontend already renders however many it gets (falls back to "Metrics unavailable" only when the array is empty).
- `label`/`description`/`id` are fixed per tab (not user-customizable) — send them anyway rather than having the frontend hardcode them, so copy changes don't require a frontend deploy.
- The three `previewMetrics` per tab must use the **same code/name/count** as that domain's own `/cards` (or the future `/inventory/cards`, `/people/cards`) entry for the same code — don't compute a separate number. Today the frontend enforces this by literally reusing the same query; keep them from drifting.
- **Operations preview codes** (fixed set of 3): `dashboard.booking_total`, `dashboard.rental_total`, `dashboard.invoice_total`.

---

## 3. `GET /dashboard/cards` (Operations)

One entry per stat tile shown in the Overview section's domain cards (Booking / Rental / Contract & Agreement / Service Offers / Invoice & Billing).

### Request

```
GET /dashboard/cards?from=2026-09-01&to=2026-09-07&customerId=all
```

| Param        | Required | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `from`, `to` | Yes      | See §1.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `customerId` | No       | `"all"` or omitted = aggregate across the whole org. Otherwise scope every count below to bookings/contracts/invoices etc. belonging to that customer. **Note:** the customer picker itself (`DASHBOARD_CUSTOMERS_MOCK`) is still mocked on the frontend — a real customer/org list endpoint is a separate, not-yet-scoped dependency. Don't block this endpoint on it; just accept whatever id shape that endpoint eventually returns (currently opaque strings). |

### Response

```ts
type DashboardCard = {
  permission: { code: string; name: string };
  count: number;
};
```

### Card catalog

Two source-data shapes matter here, and they drive different `from`/`to` semantics:

- **Event entities** (Booking, Invoice) — a booking or invoice happens on a date. "Total" for a range = events whose relevant date falls inside `[from, to]`.
- **Lifecycle entities** (Rental contract, Service contract, Service offer) — these have a start/end span, not a single event date. Filtering them by "created in range" would make old-but-still-active contracts vanish from a "This week" view, which isn't useful. Use **snapshot** semantics instead: "Total" = anything whose span overlaps `[from, to]`; "Active"/"Expiring soon" are evaluated **as of `to`** (i.e., "as of the end of the selected window" — for the default "today" case this is just "as of now").

| Code                                 | Name                   | Domain               | Semantics                                                                                                                                                                                                                                                                                                         |
| ------------------------------------ | ---------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dashboard.booking_total`            | Total bookings         | Booking              | Count of `CustomerBooking` where `booking_date` ∈ `[from, to]`, any status.                                                                                                                                                                                                                                       |
| `dashboard.booking_pending_approval` | Pending approval       | Booking              | Same, `status = PENDING_APPROVAL`.                                                                                                                                                                                                                                                                                |
| `dashboard.booking_confirmed`        | Confirmed              | Booking              | Same, `status = CONFIRMED`. Bucket `APPROVED` into this too unless product says otherwise — `APPROVED` is a transient pre-confirmation state and today's UI doesn't surface it as its own bucket.                                                                                                                 |
| `dashboard.booking_cancelled`        | Cancelled              | Booking              | Same, `status = CANCELLED`. **Keep separate from Rejected** — see note below.                                                                                                                                                                                                                                     |
| `dashboard.booking_rejected`         | Rejected               | Booking              | Same, `status = REJECTED`.                                                                                                                                                                                                                                                                                        |
| `dashboard.rental_total`             | Total rental contracts | Rental               | `RentalContractDto` where `[contractStartDate, contractEndDate]` overlaps `[from, to]`.                                                                                                                                                                                                                           |
| `dashboard.rental_active`            | Active                 | Rental               | Of the above, lifecycle status `active` as of `to` (see `rentalContractLifecycleStatus` — start ≤ `to` and (no end date or end ≥ `to`), i.e. not expired and not upcoming).                                                                                                                                       |
| `dashboard.rental_expiring_soon`     | Expiring soon          | Rental               | Of the above, active **and** `contractEndDate − to ≤ 30 days`. Matches `apps/rental-service/src/lib/rental-contract-lifecycle.ts` — 30 days is the one existing "near expiry" precedent in this codebase (`packages/document-manager/src/lib/is-near-expiry.ts`), reuse it rather than inventing a new threshold. |
| `dashboard.contract_total`           | Total contracts        | Contract & Agreement | Same overlap logic as rental, on `ServiceContractDto`.                                                                                                                                                                                                                                                            |
| `dashboard.contract_active`          | Active                 | Contract & Agreement | Same as rental_active, on the same model.                                                                                                                                                                                                                                                                         |
| `dashboard.contract_expiring_soon`   | Expiring soon          | Contract & Agreement | Same as rental_expiring_soon (30-day threshold), on the same model.                                                                                                                                                                                                                                               |
| `dashboard.service_total`            | Total service offers   | Service Offers       | Count of all service offers in the org. **Not date-filtered** — a service offer is a catalog entry with an `ACTIVE`/`INACTIVE` status field, no meaningful date range. Ignore `from`/`to` for this whole card group.                                                                                              |
| `dashboard.service_active`           | Active offers          | Service Offers       | `status = ACTIVE`.                                                                                                                                                                                                                                                                                                |
| `dashboard.service_inactive`         | Inactive offers        | Service Offers       | `status = INACTIVE`.                                                                                                                                                                                                                                                                                              |
| `dashboard.invoice_total`            | Total invoices         | Invoice & Billing    | Tax invoices where the relevant date (issue date, or created date if unissued) ∈ `[from, to]`.                                                                                                                                                                                                                    |
| `dashboard.invoice_due_soon`         | Due soon               | Invoice & Billing    | Unpaid, `due_date` ∈ `[to, to + 30 days]` (i.e. coming due soon _as measured from the end of the window_, not from today — keep it consistent with the "as of `to`" rule above).                                                                                                                                  |
| `dashboard.invoice_overdue`          | Overdue                | Invoice & Billing    | Unpaid, `due_date < to`.                                                                                                                                                                                                                                                                                          |
| `dashboard.invoice_paid`             | Paid                   | Invoice & Billing    | `status = PAID` and the paid/issue date ∈ `[from, to]`.                                                                                                                                                                                                                                                           |

**Booking status note (important — flags a live discrepancy):** the frontend mock currently ships a single combined `dashboard.booking_cancelled` card labeled "Cancelled / rejected". That's wrong and mid-fix: product explicitly wants **four** separate booking status cards (Pending approval / Confirmed / Cancelled / Rejected), matching `CustomerBookingStatus` one-to-one, with a matching 4-slice `dashboard.booking_status_breakdown` chart (§4). Build the real endpoint against the **four-code table above**, not the currently-shipped mock — the mock will be corrected to match before this endpoint is wired up.

All counts must be **non-negative integers**. Return `0`, not `null`, for a domain with no matching records.

---

## 4. `GET /dashboard/charts` (Operations)

One entry per chart widget in the Operations bento grid.

### Request

Same query params as `/cards` (§3) — `from`, `to`, `customerId`.

### Response

```ts
type DashboardChartPoint = { label: string; value: number };
type DashboardChart = {
  permission: { code: string; name: string };
  series?: DashboardChartPoint[]; // ordered — renders as line/bar trend
  breakdown?: DashboardChartPoint[]; // unordered — renders as donut, colored by label keyword (see §4c)
};
```

Exactly one of `series` / `breakdown` must be present per entry — never both, never neither.

### 4a. Chart catalog

| Code                                   | Name                      | Kind      | Notes                                                                                                                                                            |
| -------------------------------------- | ------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dashboard.booking_volume_trend`       | Booking volume            | series    | Bookings per bucket (§4b), by `booking_date`.                                                                                                                    |
| `dashboard.booking_status_breakdown`   | Bookings by status        | breakdown | 4 slices — Confirmed / Pending approval / Cancelled / Rejected — same status semantics as the four booking cards in §3.                                          |
| `dashboard.rental_expiring_by_month`   | Rental contracts expiring | series    | Count of rental contracts whose `contractEndDate` falls in each bucket.                                                                                          |
| `dashboard.contract_expiring_by_month` | Contracts expiring        | series    | Same, for service contracts.                                                                                                                                     |
| `dashboard.service_status_breakdown`   | Service offers by status  | breakdown | 2 slices — Active / Inactive. Not date-filtered (see `service_total` note in §3).                                                                                |
| `dashboard.invoice_revenue_trend`      | Invoice revenue           | series    | Sum of paid invoice amounts per bucket, by paid date. Values are currency amounts (THB), not counts — same `{label, value}` shape, just a different unit.        |
| `dashboard.invoice_status_breakdown`   | Invoices by status        | breakdown | Slices — Paid / Due soon / Overdue / Pending. Same semantics as the invoice cards in §3, plus a catch-all "Pending" slice for anything not yet due/overdue/paid. |

### 4b. Series bucketing — must match the frontend's granularity exactly

`DashboardChartPoint.label` is rendered as-is with no reformatting. The frontend already has fixed rules for how many buckets a given `[from, to]` window gets and how each bucket is labeled (`buildChartSeriesBuckets` in `dashboard-date-range.ts`) — **reproduce these server-side exactly**, so a chart doesn't visually jump when the range crosses a threshold:

Let `days = round((to − from) / 1 day) + 1` (inclusive day count).

| `days` | Bucket unit      | Bucket count / boundaries                                                                                                                | Label format                                                             |
| ------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ≤ 1    | 3-hour           | 8 fixed buckets: 00:00, 03:00, ..., 21:00 of that single day                                                                             | `12am`, `3am`, `6am`, ... (12-hour, lowercase am/pm, no leading zero)    |
| 2–7    | 1 day            | One bucket per calendar day from `from` to `to`                                                                                          | Short weekday: `Mon`, `Tue`, ...                                         |
| 8–14   | 1 day            | Same, one per day                                                                                                                        | `Mon Day`→ actually `MMM d`: `Sep 5`                                     |
| 15–62  | 7 days           | Buckets of 7 days starting at `from`; the last bucket is truncated to end at `to`                                                        | `MMM d` of the bucket's **start** date: `Sep 1`                          |
| > 62   | 1 calendar month | One bucket per calendar month from `from`'s month to `to`'s month, inclusive (partial months at either end still count as a full bucket) | `MMM` (`Sep`) if `from`/`to` are the same year, else `MMM yy` (`Sep 26`) |

If exact parity turns out to be impractical server-side, the fallback is to add a `bucket` query param that the frontend computes and sends explicitly (it already has this logic client-side) — flag that back to the frontend team rather than guessing at a different bucketing scheme, since a mismatch here is a visual bug, not a crash.

### 4c. Breakdown labels drive color — use recognizable English status words

Breakdown slices are colored by matching `label.toLowerCase()` against fixed keyword lists (`dashboard-status-color.ts`), not by an enum — so **the exact words in `label` matter**:

| Role               | Color     | Keywords that trigger it                                                   |
| ------------------ | --------- | -------------------------------------------------------------------------- |
| Good               | `#0ca30c` | paid, confirmed, approved, active, resolved, completed, occupied, ...      |
| Warning            | `#fab219` | pending, due soon, awaiting, draft, in progress, vacant, ...               |
| Serious            | `#ec835a` | no show, expiring, review, maintenance                                     |
| Critical           | `#d03b3b` | overdue, cancelled, rejected, inactive, failed, terminated, void, disabled |
| Neutral (fallback) | gray      | anything not matching the above                                            |

A label like `"Cancelled"` or `"Rejected"` will color correctly out of the box; something idiosyncratic like `"CX"` or a raw enum value like `"CANCELLED_BY_ADMIN"` won't reliably match — prefer the plain human labels already listed in the catalogs above (§3, §4a) over inventing new ones.

---

## 5. Out of scope for this document

- `/dashboard/inventory/*` and `/dashboard/people/*` — full Inventory and People dashboard endpoints. Only their 3-metric tab previews (§2) are covered here.
- A real customer/organization list endpoint to back the `customerId` filter (currently `DASHBOARD_CUSTOMERS_MOCK`, hardcoded on the frontend).
- Anything about the Inventory dashboard's own date-range-independent hierarchy/occupancy views, or the People dashboard.

## 6. Frontend cutover

Once these endpoints exist, the swap is a one-line change per function in `apps/dashboard/src/shared/services/dashboard.service.ts` (the real `axios` calls are already written there, just commented out) and deleting `dashboard.mock.ts` / `dashboard-mock-scale.ts`. No type or component changes needed — `dashboard-api.types.ts` is the contract this whole document was written against.
