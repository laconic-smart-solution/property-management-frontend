import { Button } from "@repo/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

/** Uses React Router’s history delta (same semantics as browser back / forward inside the SPA). */
export function HeaderHistoryNavigation() {
  const navigate = useNavigate();

  return (
    <div
      role="toolbar"
      aria-label="Page history navigation"
      className="flex shrink-0 items-stretch overflow-hidden rounded-lg border border-border/90 bg-muted/40 p-0.5 shadow-sm ring-1 ring-black/[0.02] backdrop-blur-sm dark:ring-white/[0.04]"
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0 rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground active:scale-[0.97]"
        onClick={() => navigate(-1)}
        title="Go back — previous page"
        aria-label="Go back to previous page"
      >
        <ChevronLeft className="size-4" aria-hidden strokeWidth={2} />
      </Button>
      <div
        className="mx-px my-1 w-px shrink-0 self-center bg-border/90"
        aria-hidden
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0 rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground active:scale-[0.97]"
        onClick={() => navigate(1)}
        title="Go forward — next page"
        aria-label="Go forward to next page"
      >
        <ChevronRight className="size-4" aria-hidden strokeWidth={2} />
      </Button>
    </div>
  );
}
