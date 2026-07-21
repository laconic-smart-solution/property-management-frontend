import { Button } from "@repo/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

/** SPA history back / forward — quiet chrome, not a boxed control. */
export function HeaderHistoryNavigation() {
  const navigate = useNavigate();

  return (
    <div
      role="toolbar"
      aria-label="Page history navigation"
      className="flex shrink-0 items-center gap-0.5"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        onClick={() => navigate(-1)}
        title="Go back"
        aria-label="Go back to previous page"
      >
        <ChevronLeft className="size-4" aria-hidden strokeWidth={2} />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        onClick={() => navigate(1)}
        title="Go forward"
        aria-label="Go forward to next page"
      >
        <ChevronRight className="size-4" aria-hidden strokeWidth={2} />
      </Button>
    </div>
  );
}
