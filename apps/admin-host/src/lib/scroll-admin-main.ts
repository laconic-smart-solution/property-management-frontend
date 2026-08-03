/** Soft decelerating glide — quick depart, long settle (~iOS scroll feel). */
const SCROLL_DURATION_MS = 520;

/** The admin shell scroll surface (not `window`). */
export function getAdminMain(): HTMLElement | null {
  return document.querySelector("main");
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Exponential ease-out — accelerates away from the cards, then eases
 * into the detail section (distinct from symmetric ease-in-out cubic).
 */
function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - 2 ** (-10 * t);
}

type ScrollAnimation = {
  cancel: () => void;
  /** Retarget mid-flight (lazy panel layout) without a hard jump. */
  setTarget: (top: number) => void;
};

let activeScroll: ScrollAnimation | null = null;

/**
 * Animate `<main>.scrollTop` to `targetTop` with an ease-out glide.
 * A new call cancels any in-flight animation (no queue — FR-3).
 */
function animateAdminMainScrollTo(
  targetTop: number,
  durationMs: number = SCROLL_DURATION_MS,
): () => void {
  const main = getAdminMain();
  if (!main) return () => {};

  const clampedTarget = () => {
    const max = Math.max(0, main.scrollHeight - main.clientHeight);
    return Math.min(max, Math.max(0, targetTop));
  };

  if (prefersReducedMotion() || durationMs <= 0) {
    activeScroll?.cancel();
    activeScroll = null;
    main.scrollTop = clampedTarget();
    return () => {};
  }

  activeScroll?.cancel();

  let to = clampedTarget();
  let from = main.scrollTop;
  let startTime = performance.now();
  let rafId = 0;
  let cancelled = false;

  const tick = (now: number) => {
    if (cancelled) return;

    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / durationMs);
    const eased = easeOutExpo(t);
    main.scrollTop = from + (to - from) * eased;

    if (t < 1) {
      rafId = requestAnimationFrame(tick);
      return;
    }

    main.scrollTop = to;
    if (activeScroll?.cancel === cancel) activeScroll = null;
  };

  const cancel = () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
    if (activeScroll?.cancel === cancel) activeScroll = null;
  };

  const setTarget = (nextTop: number) => {
    targetTop = nextTop;
    to = clampedTarget();
    from = main.scrollTop;
    startTime = performance.now();
  };

  activeScroll = { cancel, setTarget };
  rafId = requestAnimationFrame(tick);

  return cancel;
}

function elementOffsetInMain(element: HTMLElement, main: HTMLElement): number {
  const mainRect = main.getBoundingClientRect();
  const elRect = element.getBoundingClientRect();
  return Math.max(0, main.scrollTop + (elRect.top - mainRect.top));
}

/** Scroll the admin shell `<main>` region to the top. */
export function scrollAdminMainToTop(
  behavior: ScrollBehavior = "smooth",
  durationMs: number = SCROLL_DURATION_MS,
) {
  if (behavior === "auto" || prefersReducedMotion()) {
    activeScroll?.cancel();
    activeScroll = null;
    const main = getAdminMain();
    if (main) main.scrollTop = 0;
    return;
  }
  animateAdminMainScrollTo(0, durationMs);
}

/**
 * Scroll `<main>` so `element` aligns near the top of the viewport.
 * Uses a decelerating glide (not browser-default smooth scroll).
 */
export function scrollAdminMainToElement(
  element: HTMLElement,
  behavior: ScrollBehavior = "smooth",
) {
  const main = getAdminMain();
  if (!main) {
    element.scrollIntoView({
      behavior: prefersReducedMotion() || behavior === "auto" ? "auto" : "smooth",
      block: "start",
    });
    return;
  }

  const nextTop = elementOffsetInMain(element, main);

  if (behavior === "auto" || prefersReducedMotion()) {
    activeScroll?.cancel();
    activeScroll = null;
    main.scrollTop = nextTop;
    return;
  }

  // Retarget an in-flight animation when layout shifts (lazy panels).
  if (activeScroll) {
    activeScroll.setTarget(nextTop);
    return;
  }

  animateAdminMainScrollTo(nextTop);
}

/**
 * Move focus to the detail target without the browser scrolling the focused
 * card back into view, then animate `<main>` so the section sits at the top.
 *
 * Retargets across paint / layout (lazy panel mount) so the first tab click
 * after app load still lands correctly — without stacking jarring restarts.
 */
export function focusAndScrollAdminMainToElement(
  element: HTMLElement,
  behavior: ScrollBehavior = "smooth",
) {
  if (!element.hasAttribute("tabindex")) {
    element.tabIndex = -1;
  }
  element.focus({ preventScroll: true });

  const run = () => scrollAdminMainToElement(element, behavior);
  run();

  const raf1 = requestAnimationFrame(() => {
    run();
    requestAnimationFrame(run);
  });

  // One late retarget after Suspense/lazy layout settles.
  const late = window.setTimeout(run, 280);

  const observer = new ResizeObserver(() => run());
  observer.observe(element);
  const stopObserver = window.setTimeout(() => observer.disconnect(), 500);

  return () => {
    cancelAnimationFrame(raf1);
    window.clearTimeout(late);
    window.clearTimeout(stopObserver);
    observer.disconnect();
  };
}
