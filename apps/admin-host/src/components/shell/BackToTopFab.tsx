import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { Button, cn } from "@repo/ui";
import {
  getAdminMain,
  scrollAdminMainToTop,
} from "@/lib/scroll-admin-main";

/** Show once `scrollTop` exceeds half the main viewport height. */
const VIEWPORT_THRESHOLD = 0.5;

/**
 * Floating "Back to top" control for the admin shell.
 * Appears on every page once the main content area is scrolled past the threshold.
 */
export function BackToTopFab() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const main = getAdminMain();
    if (!main) return;

    const update = () => {
      const { scrollTop, clientHeight, scrollHeight } = main;
      const canScroll = scrollHeight > clientHeight + 1;
      const pastThreshold = scrollTop > VIEWPORT_THRESHOLD * clientHeight;
      setVisible(canScroll && pastThreshold);
    };

    update();
    main.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    return () => {
      main.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <Button
      type="button"
      variant="default"
      size="sm"
      aria-label="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      className={cn(
        /* Sit above HistoryNavigationFab (bottom-6 + ~56px control). */
        "fixed bottom-[5.25rem] right-6 z-40 gap-1.5 rounded-full border-primary bg-primary px-3 py-1.5",
        "text-[13px] font-normal text-primary-foreground shadow-sm",
        "hover:border-primary hover:bg-primary hover:text-primary-foreground",
        "transition-[opacity,transform] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
        visible
          ? "back-to-top-fab pointer-events-auto scale-100 opacity-100"
          : "pointer-events-none scale-90 opacity-0",
      )}
      onClick={() => scrollAdminMainToTop("smooth")}
    >
      <ArrowUp className="size-4 shrink-0 text-primary-foreground" aria-hidden />
      <span>Back to top</span>
    </Button>
  );
}
