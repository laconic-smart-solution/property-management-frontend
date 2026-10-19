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

const navArrowButtonClassName = cn(
  "size-8 rounded-md p-0 text-[#D49A42]",
  "hover:bg-[#D49A42]/10 hover:text-[#D49A42]",
  "focus-visible:ring-2 focus-visible:ring-[#D49A42]/60",
  "disabled:pointer-events-none disabled:opacity-30",
  "transition-colors cursor-pointer",
);

/**
 * Global SPA history back / forward — top-left under navbar beside sidebar.
 * Transparent background with orange arrow icons.
 */
export function HistoryNavigationFab({ className }: { className?: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHome = pathname === "/home";
  const canGoForward = useCanGoForward();

  return (
    <div
      role="toolbar"
      aria-label="Page history navigation"
      className={cn("flex items-center gap-0.5", className)}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={isHome}
        className={navArrowButtonClassName}
        onClick={() => navigate(-1)}
        title={isHome ? "Already on home" : "Go back"}
        aria-label={
          isHome ? "Back unavailable on home" : "Go back to previous page"
        }
      >
        <ArrowLeft className="size-5 text-[#D49A42]" aria-hidden strokeWidth={2.5} />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={!canGoForward}
        className={navArrowButtonClassName}
        onClick={() => navigate(1)}
        title={canGoForward ? "Go forward" : "No forward history"}
        aria-label={
          canGoForward
            ? "Go forward to next page"
            : "Forward unavailable — no next page in history"
        }
      >
        <ArrowRight className="size-5 text-[#D49A42]" aria-hidden strokeWidth={2.5} />
      </Button>
    </div>
  );
}
