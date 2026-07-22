import { Button, cn } from "@repo/ui";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

/**
 * Global SPA history back / forward — fixed bottom-right floating control.
 * Icon-only; primary color for visibility and clear directional arrows.
 */
export function HistoryNavigationFab() {
  const navigate = useNavigate();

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
        className={cn(
          "size-10 rounded-full text-primary-foreground",
          "hover:bg-primary-foreground/20 hover:text-primary-foreground",
          "focus-visible:ring-2 focus-visible:ring-primary-foreground/60",
        )}
        onClick={() => navigate(-1)}
        title="Go back"
        aria-label="Go back to previous page"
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
        className={cn(
          "size-10 rounded-full text-primary-foreground",
          "hover:bg-primary-foreground/20 hover:text-primary-foreground",
          "focus-visible:ring-2 focus-visible:ring-primary-foreground/60",
        )}
        onClick={() => navigate(1)}
        title="Go forward"
        aria-label="Go forward to next page"
      >
        <ArrowRight className="size-5" aria-hidden strokeWidth={2.5} />
      </Button>
    </div>
  );
}
