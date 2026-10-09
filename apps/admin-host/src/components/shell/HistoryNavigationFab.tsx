import { useEffect, useRef, useState } from "react";
import { Button, cn } from "@repo/ui";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  useLocation,
  useNavigate,
  useNavigationType,
} from "react-router-dom";

type BrowserHistoryState = { idx?: number };

function readHistoryIdx(): number {
  const state = window.history.state as BrowserHistoryState | null;
  return typeof state?.idx === "number" ? state.idx : 0;
}

/** True when the SPA session has entries ahead of the current history index. */
function useCanGoForward(): boolean {
  const location = useLocation();
  const navigationType = useNavigationType();
  const maxIdxRef = useRef(readHistoryIdx());
  const [canGoForward, setCanGoForward] = useState(false);

  useEffect(() => {
    const idx = readHistoryIdx();

    if (navigationType === "PUSH") {
      // Push truncates any forward entries.
      maxIdxRef.current = idx;
    } else if (idx > maxIdxRef.current) {
      maxIdxRef.current = idx;
    }

    setCanGoForward(idx < maxIdxRef.current);
  }, [location.key, navigationType]);

  return canGoForward;
}

const fabIconButtonClassName = cn(
  "size-10 rounded-full text-primary-foreground",
  "hover:bg-primary-foreground/20 hover:text-primary-foreground",
  "focus-visible:ring-2 focus-visible:ring-primary-foreground/60",
  "disabled:pointer-events-none disabled:opacity-40",
);

/**
 * Global SPA history back / forward — fixed bottom-right floating control.
 * Icon-only; primary color for visibility and clear directional arrows.
 * Back is disabled on the home layout; forward is disabled with no forward history.
 */
export function HistoryNavigationFab() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHome = pathname === "/home";
  const canGoForward = useCanGoForward();

  return (
    <div
      role="toolbar"
      aria-label="Page history navigation"
      className={cn(
        "fixed bottom-6 right-6 z-40 flex items-center gap-1 rounded-full p-1.5",
        "border-2 border-primary/40 bg-primary text-primary-foreground",
        "shadow-lg shadow-primary/25",
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={isHome}
        className={fabIconButtonClassName}
        onClick={() => navigate(-1)}
        title={isHome ? "Already on home" : "Go back"}
        aria-label={
          isHome ? "Back unavailable on home" : "Go back to previous page"
        }
      >
        <ArrowLeft className="size-5" aria-hidden strokeWidth={2.5} />
      </Button>

      <span
        className="h-5 w-px shrink-0 bg-primary-foreground/35"
        aria-hidden
      />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={!canGoForward}
        className={fabIconButtonClassName}
        onClick={() => navigate(1)}
        title={canGoForward ? "Go forward" : "No forward history"}
        aria-label={
          canGoForward
            ? "Go forward to next page"
            : "Forward unavailable — no next page in history"
        }
      >
        <ArrowRight className="size-5" aria-hidden strokeWidth={2.5} />
      </Button>
    </div>
  );
}
