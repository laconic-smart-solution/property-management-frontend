import { useEffect, useState, type RefObject } from "react";

function findScrollParent(node: HTMLElement | null): HTMLElement | Window {
  let current = node?.parentElement ?? null;
  while (current && current !== document.body) {
    const overflowY = getComputedStyle(current).overflowY;
    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") {
      return current;
    }
    current = current.parentElement;
  }
  return window;
}

function readScrollTop(scroller: HTMLElement | Window): number {
  return scroller instanceof Window ? window.scrollY : scroller.scrollTop;
}

/** True only while the nearest scroll surface is at (or within a few px of) the top. */
export function useRevealAtScrollTop(
  targetRef: RefObject<HTMLElement | null>,
  thresholdPx = 8,
): boolean {
  const [revealed, setRevealed] = useState(true);

  useEffect(() => {
    const scroller = findScrollParent(targetRef.current);
    const update = () => {
      setRevealed(readScrollTop(scroller) <= thresholdPx);
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });
    return () => scroller.removeEventListener("scroll", update);
  }, [targetRef, thresholdPx]);

  return revealed;
}
