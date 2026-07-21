# PRD: Card Click → Auto Scroll & Focus (with Back to Top Action)

**Module:** Property Management Dashboard
**Feature Area:** Navigation / UX Enhancement
**Status:** Draft
**Author:** Wunna
**Date:** 2026-07-21

---

## 1. Background / Context

In the current Property Management dashboard, clicking a summary card (Analytics & Reporting, Property Management, Booking & Reservation, Users, Organizations, Company Services, etc.) drills down into a detail section below (Projects → Buildings → Floors → Units table).

However, when a user clicks a card, the page does not auto-adjust scroll position, so the user has to manually scroll down to find the detail section. With a large number of cards (grid layout, multiple rows), the detail section often sits far below the fold, creating friction in the user experience.

## 2. Problem Statement

- After clicking a card, the user cannot immediately see the result/detail section within the viewport.
- Manual scrolling slows down the workflow, especially as the card grid grows (e.g. dashboards with ~15 cards like Company Services, Contracts & Agreements, etc.).
- After viewing the detail section, users also have to manually scroll back up to return to the card list.

## 3. Goals

1. When a card is clicked, the main content area should **auto-scroll** to the relevant detail section and provide visual **focus**.
2. Add a **"Back to Top" action button** so users can return to the card list (top of page) in one click from the detail section.

### Non-Goals
- Card layout/design changes are out of scope.
- Changes to the detail section's data-fetching logic are out of scope (this PRD covers scroll/focus behavior only).

## 4. User Stories

| # | As a... | I want to... | So that... |
|---|---|---|---|
| 1 | Dashboard user | clicking a card (e.g. Property Management) to auto-scroll to its detail section | I can see the detail data immediately without manual scrolling |
| 2 | Dashboard user | to visually distinguish which card is selected after scrolling | I don't lose context |
| 3 | Dashboard user | to return to the top of the page with a single button click from the detail section | I can easily re-select another card |

## 5. Functional Requirements

### 5.1 Card Click → Auto Scroll & Focus

- **FR-1:** When a card (in the summary cards row) is clicked/tapped:
  - The selected card must show a visual highlight state (as seen in the screenshot — the Property Management card with an orange border and light background).
  - The corresponding detail section (e.g. the "Property Management" detail panel with Occupancy/Occupied/Units + Projects/Buildings/Floors) must be scrolled into view within the main scroll container using **smooth scroll** (CSS `scroll-behavior: smooth` or JS `scrollIntoView({behavior: 'smooth', block: 'start'})`).
  - Scroll target position: the detail section's heading (e.g. "Property Management") should align near the top of the viewport (below any sticky header, if present).
- **FR-2:** After scrolling to the detail section, provide a short-duration (~300–500ms) focus indication (e.g. a subtle highlight/fade animation) to draw the user's eye to that area.
- **FR-3:** If the user clicks a different card in quick succession (before the previous scroll/detail change completes), the current scroll animation must be interrupted/restarted so it scrolls to the most recently clicked card's detail section (no queuing).
- **FR-4:** If detail data is still loading (async fetch) at the time of the card click, scrolling should not wait for data to arrive — scroll to the section showing a skeleton/placeholder, then update data in place (avoid a second scroll jump once data loads).

### 5.2 Back to Top Action Button

- **FR-5:** On the drill-down detail page (Projects/Buildings/Floors panel), once the main content area is scrolled past **50% of the viewport height**, a **"Back to Top" floating action button (FAB)** must appear.
  - Threshold: `scrollTop > 0.5 * viewportHeight` (viewport-relative, so it stays consistent across devices).
  - Scope: this button applies only to the drill-down detail page — it should **not** appear on the main dashboard (summary card grid) page.
  - Position: fixed/sticky at the bottom-right corner of the main content area.
  - Icon: up-arrow (↑) icon, with an optional "Back to top" label.
- **FR-6:** Clicking the button smoothly scrolls the main content area back to the top (scroll position 0).
- **FR-7:** Once scroll position returns near the top (below the threshold), the button must fade out/hide again.
- **FR-8:** Clicking "Back to Top" does **not** clear the selected card's highlight state — the highlight persists so that if the user scrolls back down, context is not lost.

## 6. UI/UX Behavior Notes

- Scroll animation duration: 300–500ms, using an ease-in-out curve (to avoid jarring motion).
- The scroll-into-view behavior must also work correctly on mobile/tablet viewports (responsive).
- For users with `prefers-reduced-motion` enabled, the scroll animation must fall back to an instant jump (accessibility).
- Keyboard navigation: activating a card via Enter/Space key must trigger the same auto-scroll behavior as a click.

## 7. Edge Cases

| Case | Expected Behavior |
|---|---|
| User clicks a card that is already selected | **No-op** — no scroll/re-focus occurs; highlight state remains unchanged |
| Detail section data is empty/error | Scroll behavior still runs normally; the empty/error state is displayed in place |
| User is manually scrolling when a card is clicked | Manual scroll is overridden; auto-scroll takes priority |
| Main content area is shorter than the viewport (little content) | The Back to Top button should not be shown (no scrolling is needed) |

## 8. Acceptance Criteria

- [ ] Clicking a card scrolls to the corresponding detail section via smooth scroll within 500ms.
- [ ] After scrolling, the detail section's heading is visible within the viewport (not hidden behind any sticky header).
- [ ] The selected card shows a clear visual highlight state.
- [ ] On the drill-down detail page, the Back to Top button appears once scrollTop exceeds 50% of viewport height, and disappears below that threshold.
- [ ] Clicking the Back to Top button smoothly scrolls back to the top of the page.
- [ ] Clicking an already-selected card results in no scroll/re-focus (no-op).
- [ ] With `prefers-reduced-motion` enabled, scrolling becomes an instant jump.
- [ ] Behavior works correctly on mobile viewports.

## 9. Success Metrics

- Average time from card click to detail section being viewed (reduction in manual scroll time).
- Reduction in user feedback/complaints related to "having to scroll to find the detail section."

## 10. Decisions Log

| Question | Decision |
|---|---|
| Re-clicking an already-selected card | No-op |
| Back to Top button scope | Drill-down detail page only — not shown on the main dashboard grid |
| Scroll threshold unit | Viewport-relative (50% of viewport height) |